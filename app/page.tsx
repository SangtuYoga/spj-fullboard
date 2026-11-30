'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { DEFAULT_SETTINGS, durasi, kota, rentang, tglId, amounts, values, rp, type Kategori, type Rec, type Settings } from '@/lib/calc';
import { loadTemplate, mergedDocx, singleDocx, type Tpl } from '@/lib/merge';

type Row = Rec & { ikut: boolean };
const LABEL: Record<Kategori, string> = { kanwil: 'Kanwil', pusat: 'Pusat' };
const CHUNK = 50; // maksimal pegawai per file gabungan agar Word tetap ringan

function save(data: Uint8Array | Blob, name: string) {
  const blob = data instanceof Blob ? data : new Blob([data as BlobPart]);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const safe = (s: string) => s.replace(/[\\/:*?"<>|]+/g, '').trim();
const tick = () => new Promise((r) => setTimeout(r));

export default function Page() {
  const [rows, setRows] = useState<Row[]>([]);
  const [fileName, setFileName] = useState('');
  const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
  const [dbOn, setDbOn] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [hist, setHist] = useState<any[]>([]);
  const [sets, setSets] = useState<any[]>([]);
  const [setId, setSetId] = useState<number | null>(null);
  const [setName, setSetName] = useState('');
  const [q, setQ] = useState('');
  const tpl = useRef<Partial<Record<Kategori, ArrayBuffer>>>({});

  const loadHist = () => fetch('/api/history').then((r) => r.json()).then((d) => setHist(d.rows ?? [])).catch(() => {});
  const loadSets = () => fetch('/api/datasets').then((r) => r.json()).then((d) => setSets(d.rows ?? [])).catch(() => {});
  useEffect(() => {
    loadSets();
    fetch('/api/settings').then((r) => r.json()).then((d) => { setS(d.settings); setDbOn(d.db); }).catch(() => {});
    loadHist();
  }, []);

  const sel = useMemo(() => rows.filter((r) => r.ikut), [rows]);
  const cnt = (k: Kategori) => sel.filter((r) => r.kategori === k).length;
  const noSpd = rows.filter((r) => !r.nomorSpd).length;

  async function upload(f: File) {
    setErr(''); setMsg('Membaca Excel…'); setRows([]);
    const fd = new FormData(); fd.append('file', f);
    const res = await fetch('/api/parse', { method: 'POST', body: fd });
    const d = await res.json();
    if (!res.ok) { setErr(d.error || 'Gagal membaca file'); setMsg(''); return; }
    setFileName(f.name); setSetId(null); setSetName(f.name.replace(/\.xls[xm]?$/i, ''));
    setRows((d.records as Rec[]).map((r) => ({ ...r, ikut: !!r.nomorSpd })));
    setMsg(`Terbaca ${d.records.length} baris dari sheet "${d.sheet}".`);
  }

  async function tmpl(k: Kategori): Promise<Tpl> {
    if (!tpl.current[k]) tpl.current[k] = await (await fetch(`/templates/${k}.docx`)).arrayBuffer();
    return loadTemplate(tpl.current[k]!);
  }
  const base = () => safe(fileName.replace(/\.xls[xm]?$/i, '')) || 'basis_rekon';

  async function run(job: () => Promise<void>) {
    setBusy(true); setErr('');
    try { await job(); await fetch('/api/history', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: fileName, total: sel.length, kanwil: cnt('kanwil'), pusat: cnt('pusat') }) }); loadHist(); }
    catch (e: any) { setErr('Gagal membuat dokumen: ' + (e?.message ?? e)); }
    setBusy(false);
  }

  const gabungan = (k: Kategori) => run(async () => {
    const list = sel.filter((r) => r.kategori === k);
    const t = await tmpl(k);
    const files: [string, Uint8Array][] = [];
    for (let i = 0; i < list.length; i += CHUNK) {
      setMsg(`Menyusun ${LABEL[k]} ${i + 1}–${Math.min(i + CHUNK, list.length)} dari ${list.length}…`); await tick();
      const part = list.slice(i, i + CHUNK);
      files.push([`SPJ ${LABEL[k]} ${files.length + 1}.docx`, await mergedDocx(t, part.map((r) => values(r, s)))]);
    }
    if (files.length === 1) save(files[0][1], `SPJ ${LABEL[k]} - ${base()}.docx`);
    else { const z = new JSZip(); files.forEach(([n, b]) => z.file(n, b)); save(await z.generateAsync({ type: 'blob' }), `SPJ ${LABEL[k]} - ${base()}.zip`); }
    setMsg(`Selesai: ${list.length} pegawai ${LABEL[k]}.`);
  });

  const perPegawai = () => run(async () => {
    const z = new JSZip();
    const t = { kanwil: await tmpl('kanwil'), pusat: await tmpl('pusat') };
    for (let i = 0; i < sel.length; i++) {
      const r = sel[i];
      setMsg(`Membuat dokumen ${i + 1}/${sel.length}: ${r.nama}`); await tick();
      z.folder(LABEL[r.kategori])!.file(`${String(r.no).padStart(3, '0')} - ${safe(r.nama)}.docx`, await singleDocx(t[r.kategori], values(r, s)));
    }
    save(await z.generateAsync({ type: 'blob' }), `SPJ per pegawai - ${base()}.zip`);
    setMsg(`Selesai: ${sel.length} dokumen.`);
  });

  async function saveData() {
    const body = JSON.stringify({ id: setId, name: setName || fileName || 'Tanpa nama', rows });
    const r = await fetch('/api/datasets', { method: setId ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body });
    const d = await r.json();
    if (!r.ok) { setErr(d.error || 'Gagal menyimpan'); return; }
    setSetId(d.id); setErr(''); setMsg(`Data "${setName}" tersimpan (${rows.length} baris).`); loadSets();
  }
  async function openData(id: number) {
    const d = await (await fetch('/api/datasets?id=' + id)).json();
    if (d.error) { setErr(d.error); return; }
    setRows(d.data); setSetId(d.id); setSetName(d.name); setFileName(d.name); setErr(''); setMsg(`Dibuka: "${d.name}" (${d.data.length} baris).`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function delData(id: number) {
    if (!confirm('Hapus data tersimpan ini?')) return;
    await fetch('/api/datasets?id=' + id, { method: 'DELETE' });
    if (id === setId) setSetId(null);
    loadSets();
  }
  const addRow = () => setRows((rs) => [...rs, { no: Math.max(0, ...rs.map((r) => r.no)) + 1, nomorSpd: '', nama: '', nip: '-', pangkat: '-', jabatan: '', instansi: '',
    tingkat: 'C', hari: 4, uhPerHari: 130000, jmlTransport: 0, transportPerHari: 258000, tglSp: '', kategori: 'pusat', ikut: true }]);
  const visible = (r: Row) => !q || (r.nama + r.nomorSpd + r.instansi).toLowerCase().includes(q.toLowerCase());
  const setAll = (v: boolean) => setRows((rs) => rs.map((r) => (visible(r) ? { ...r, ikut: v } : r)));
  const shown = rows.filter(visible);
  const allOn = shown.length > 0 && shown.every((r) => r.ikut);
  const delRow = (i: number) => setRows((rs) => rs.filter((_, j) => j !== i));

  async function lembar(kind: 'nominatif' | 'hadir') {
    setBusy(true); setErr(''); setMsg(kind === 'nominatif' ? 'Menyusun Nominatif…' : 'Menyusun Daftar Hadir…'); await tick();
    try {
      const [{ Packer }, m] = await Promise.all([import('docx'), import('@/lib/lembar')]);
      const doc = kind === 'nominatif' ? m.buildNominatif(rows, s) : m.buildDaftarHadir(rows, s);
      save(await Packer.toBlob(doc), `${kind === 'nominatif' ? 'Nominatif' : 'Daftar Hadir'} - ${base()}.docx`);
      setMsg(`Selesai: ${kind === 'nominatif' ? 'Nominatif' : 'Daftar Hadir'} untuk ${rows.length} peserta.`);
    } catch (e: any) { setErr('Gagal membuat dokumen: ' + (e?.message ?? e)); }
    setBusy(false);
  }

  async function saveSettings() {
    const r = await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s) });
    setMsg(r.ok ? 'Pengaturan tersimpan di database.' : 'Pengaturan tidak tersimpan (DATABASE_URL belum diisi).');
  }
  const set = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: e.target.value });
  const patch = (i: number, p: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...p } : r)));

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">S</div><div><strong>SPJ FULLBOARD</strong><small>Workspace Perbendaharaan</small></div></div>
        <div className="nav-label">MENU UTAMA</div>
        <nav className="side-nav">
          <a href="#unggah"><span>01</span>Unggah Excel</a>
          <a href="#pengaturan"><span>02</span>Pengaturan Dokumen</a>
          <a href="#periksa"><span>03</span>Periksa Data & Cetak</a>
          <a href="#riwayat"><span>04</span>Riwayat Cetak</a>
        </nav>
        <div className="sidebar-note"><span className="status-dot"/> Sistem siap digunakan<small>Pengelolaan dokumen SPJ kegiatan</small></div>
      </aside>
      <div className="main-content">
        <header className="page-header"><div><div className="eyebrow">WORKSPACE / SPJ</div><h1>SPJ Kegiatan Fullboard</h1><p className="sub">Kelola data peserta, pengaturan dokumen, dan proses pencetakan SPJ dalam satu tempat.</p></div><div className="header-chip">● <span>Dashboard</span></div></header>

      <section className="card" id="unggah">
        <div className="section-heading"><div className="step-number">01</div><div><h2>Unggah Excel</h2><p>Mulai dengan mengunggah basis rekon atau membuka data tersimpan.</p></div></div>
        <label className={'drop' + (drag ? ' on' : '')} style={{ display: 'block' }}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) upload(f); }}>
          {fileName || 'Klik atau seret file basis_rekon (.xlsx atau .xlsm) ke sini'}
          <input type="file" accept=".xlsx,.xlsm" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
        <p className="mut" style={{ marginBottom: 0 }}>Belum punya format? <a className="btn ghost" href="/templates/template_import_spj.xlsx" download="template_import_spj.xlsx">Unduh template Excel</a> berisi kolom yang dibaca, contoh baris, dan petunjuk pengisian.</p>
        {err && <p className="err">{err}</p>}
        {!err && msg && <p className="mut">{msg}</p>}
        {sets.length > 0 && (<>
          <h2 style={{ marginTop: 16 }}>Atau buka data tersimpan</h2>
          <table><tbody>{sets.map((x) => (
            <tr key={x.id}><td>{x.name}</td><td>{x.jumlah} baris</td><td>{new Date(x.updated_at).toLocaleString('id-ID')}</td>
              <td><button className="ghost" onClick={() => openData(x.id)}>Buka</button> <button className="ghost" onClick={() => delData(x.id)}>Hapus</button></td></tr>))}</tbody></table>
        </>)}
      </section>

      <section className="card" id="pengaturan">
        <div className="section-heading"><div className="step-number">02</div><div><h2>Pengaturan dokumen</h2><p>Lengkapi informasi kegiatan dan pejabat penandatangan.</p></div></div>

        <div className="grp">
          <h3>Kegiatan</h3>
          <div className="grid2">
            <div className="full"><label>Nama kegiatan</label>
              <input type="text" value={s.kegiatan} onChange={set('kegiatan')} placeholder="Contoh: Rapat Koordinasi Penyusunan Laporan Keuangan" />
              <small className="hint">Muncul di Kwitansi, SPD, dan SPTJM setelah kata “Kegiatan”.</small></div>
            <div><label>Lokasi kegiatan / tempat tujuan</label>
              <input type="text" value={s.lokasi} onChange={set('lokasi')} placeholder="Contoh: Hotel Indonesia, Bali" />
              <small className="hint">Format “nama tempat, kota”. Kota (setelah koma terakhir) dipakai untuk tanda tangan dan tempat tujuan SPD.</small></div>
            <div><label>Tempat berangkat (SPD dan Kwitansi)</label>
              <input type="text" value={s.tempatBerangkat} onChange={set('tempatBerangkat')} placeholder="Contoh: Jakarta" />
              <small className="hint">Diisi sebagai kota/tempat asal perjalanan. Akan muncul pada kolom Tempat Berangkat di SPD dan asal perjalanan pada Kwitansi.</small></div>
            <div><label>Akun pembayaran (M.A / Akun)</label>
              <input type="text" value={s.akun} onChange={set('akun')} placeholder="Contoh: 7868.EBA.994.002.O.524119" /></div>
          </div>
        </div>

        <div className="grp">
          <h3>Waktu</h3>
          <div className="grid2">
            <div><label>Tanggal mulai</label><input type="date" value={s.tglMulai} onChange={set('tglMulai')} />
              <small className="hint">Contoh: 07/07/2026 · Tanggal berangkat di SPD.</small></div>
            <div><label>Tanggal selesai</label><input type="date" value={s.tglSelesai} onChange={set('tglSelesai')} />
              <small className="hint">Contoh: 10/07/2026 · Tanggal kembali di SPD dan tanggal tanda tangan.</small></div>
          </div>
          {s.tglMulai && s.tglSelesai && s.tglSelesai < s.tglMulai && <p className="err">Tanggal selesai lebih awal dari tanggal mulai.</p>}
          {(() => { const d = durasi(s.tglMulai, s.tglSelesai); const n = rows.filter((r) => r.ikut && d && r.hari !== d).length;
            return n > 0 ? <p className="err">{n} pegawai terpilih punya kolom Hari ≠ {d}. SPD tetap menulis {d} hari; uang harian tetap dihitung dari kolom Hari.</p> : null; })()}
        </div>

        <div className="grp">
          <h3>Penandatangan</h3>
          <div className="grid2">
            <div><label>Pejabat Pembuat Komitmen — nama</label><input type="text" value={s.ppkNama} onChange={set('ppkNama')} placeholder="Contoh: Nama lengkap PPK" /></div>
            <div><label>NIP PPK</label><input type="text" value={s.ppkNip} onChange={set('ppkNip')} placeholder="Contoh: 198205262006041001" /></div>
            <div><label>Bendahara Pengeluaran — nama</label><input type="text" value={s.bendaharaNama} onChange={set('bendaharaNama')} placeholder="Contoh: Nama lengkap Bendahara" /></div>
            <div><label>NIP Bendahara</label><input type="text" value={s.bendaharaNip} onChange={set('bendaharaNip')} placeholder="Contoh: 199206072017121001" /></div>
          </div>
        </div>

        <div className="grp">
          <h3>Nominatif dan daftar hadir</h3>
          <div className="grid2">
            <div><label>Nomor Surat Perintah</label><input type="text" value={s.suratPerintah} onChange={set('suratPerintah')} placeholder="Contoh: SEK.3-KU.04.02-03" /></div>
            <div><label>Nomor Surat Keputusan</label><input type="text" value={s.suratKeputusan} onChange={set('suratKeputusan')} placeholder="Contoh: SEK.3-06.KU.04.02" /></div>
            <div className="full"><label>Uraian kegiatan sesuai POK (satu baris = satu butir)</label>
              <textarea rows={3} value={s.uraianPok} onChange={(e) => setS({ ...s, uraianPok: e.target.value })} placeholder={"Contoh:\nLayanan Perkantoran\nOperasional dan Pemeliharaan Kantor\nPengelola Keuangan dan BMN"} /></div>
            <div><label>Pelaksana Kegiatan di Nominatif — nama</label><input type="text" value={s.pelaksanaNama} onChange={set('pelaksanaNama')} placeholder="Contoh: Nama pelaksana kegiatan" /></div>
            <div><label>NIP</label><input type="text" value={s.pelaksanaNip} onChange={set('pelaksanaNip')} placeholder="Contoh: 198312032009011003" /></div>
            <div><label>Pelaksana Kegiatan di Daftar Hadir — nama</label><input type="text" value={s.hadirNama} onChange={set('hadirNama')} placeholder="Contoh: Nama penanggung jawab daftar hadir" /></div>
            <div><label>NIP</label><input type="text" value={s.hadirNip} onChange={set('hadirNip')} placeholder="Contoh: 197701152006041001" /></div>
            <div><label>Baris per halaman Daftar Hadir</label>
              <input type="number" min={5} max={30} value={s.hadirPerHalaman} onChange={(e) => setS({ ...s, hadirPerHalaman: +e.target.value })} />
              <small className="hint">Makin sedikit baris, makin tinggi kotak tanda tangan (15 ≈ 1,2 cm; 10 ≈ 1,9 cm).</small></div>
          </div>
        </div>

        <div className="preview">
          <b>Contoh di dokumen</b>
          <div>Kegiatan {s.kegiatan}</div>
          <div>Perjalanan: {s.tempatBerangkat || '[tempat berangkat]'} – {s.lokasi || '[tempat tujuan]'}</div>
          <div>pada tanggal {rentang(s.tglMulai, s.tglSelesai)} · lama {durasi(s.tglMulai, s.tglSelesai)} hari</div>
          <div>Tanda tangan dan “Dikeluarkan di”: {kota(s.lokasi)}, {tglId(s.tglSelesai)}</div>
        </div>

        <div className="row" style={{ marginTop: 12 }}>
          <button className="ghost" onClick={saveSettings} disabled={!dbOn}>Simpan ke database</button>
          <span className="mut">{dbOn ? 'Terhubung ke Neon.' : 'Database belum terhubung (opsional) — nilai tetap dipakai untuk sesi ini.'}</span>
        </div>
      </section>

      {rows.length > 0 && (
        <section className="card data-card" id="periksa">
          <div className="section-heading"><div className="step-number">03</div><div><h2>Periksa data lalu cetak</h2><p>Validasi peserta, pilih data yang akan diproses, lalu unduh dokumen SPJ.</p></div></div>
          <div className="stats stats-cards">
            <div className="stat-card"><span>Dipilih untuk dicetak</span><strong>{sel.length}</strong><small>dari {rows.length} total peserta</small></div>
            <div className="stat-card"><span>Peserta Kanwil</span><strong>{cnt('kanwil')}</strong><small>Data terpilih</small></div>
            <div className="stat-card"><span>Peserta Pusat</span><strong>{cnt('pusat')}</strong><small>Data terpilih</small></div>
            <div className="stat-card"><span>Belum memiliki SPD</span><strong className={noSpd ? 'stat-warn' : ''}>{noSpd}</strong><small>{noSpd ? 'Tidak akan ikut dicetak' : 'Seluruh baris memiliki SPD'}</small></div>
          </div>
          <div className="data-toolbar">
            <div className="search-wrap"><span>⌕</span>
            <input type="text" placeholder="Cari nama, nomor SPD, atau instansi…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <button className="ghost" onClick={() => setAll(true)}>Pilih semua</button>
            <button className="ghost" onClick={() => setAll(false)}>Batalkan pilihan</button>
            <button className="primary-soft" onClick={addRow}>＋ Tambah peserta</button>
          </div>
          <div className="save-toolbar"><div><strong>{shown.length} baris ditampilkan</strong><small>Centang peserta yang akan dimasukkan ke dokumen gabungan.</small></div><div className="row"><input type="text" placeholder="Nama data" value={setName} onChange={(e) => setSetName(e.target.value)} style={{ maxWidth: 220 }} /><button onClick={saveData} disabled={!dbOn}>{setId ? 'Simpan perubahan' : 'Simpan data'}</button></div>{!dbOn && <span className="mut">Simpan permanen memerlukan database.</span>}</div>
          <div className="tbl"><table>
            <thead><tr><th><input type="checkbox" title="Pilih / batalkan semua" checked={allOn} onChange={(e) => setAll(e.target.checked)} /></th><th>No</th><th>Nama</th><th>Nomor SPD</th><th>NIP</th><th>Pangkat/Gol</th><th>Jabatan</th><th>Instansi</th><th>Tk</th><th>Tgl SP</th><th>Jenis</th>
              <th className="r">Hari</th><th className="r">UH/hari</th><th className="r">Jml transp.</th><th className="r">Transp./hari</th><th className="r">Total</th><th></th></tr></thead>
            <tbody>{rows.map((r, i) => {
              const hit = (r.nama + r.nomorSpd + r.instansi).toLowerCase().includes(q.toLowerCase());
              if (q && !hit) return null;
              const t = (k: keyof Rec, w = 140) => (<td><input className="cell" style={{ width: w }} value={String(r[k])} onChange={(e) => patch(i, { [k]: e.target.value } as any)} /></td>);
              const n = (k: keyof Rec, w = 90) => (<td><input className="cell r" type="number" style={{ width: w }} value={r[k] as number} onChange={(e) => patch(i, { [k]: +e.target.value } as any)} /></td>);
              return (
              <tr key={i} className={r.ikut ? '' : 'off'}>
                <td><input type="checkbox" checked={r.ikut} onChange={(e) => patch(i, { ikut: e.target.checked })} /></td>
                {n('no', 56)}{t('nama', 200)}{t('nomorSpd', 180)}{t('nip', 160)}{t('pangkat', 190)}{t('jabatan', 220)}{t('instansi', 170)}{t('tingkat', 44)}{t('tglSp', 110)}
                <td><select style={{ width: 84 }} value={r.kategori} onChange={(e) => patch(i, { kategori: e.target.value as Kategori })}>
                  <option value="kanwil">Kanwil</option><option value="pusat">Pusat</option></select></td>
                {n('hari', 60)}{n('uhPerHari', 100)}{n('jmlTransport', 70)}{n('transportPerHari', 100)}
                <td className="r">{rp(amounts(r).total)}</td>
                <td><button className="ghost" title="Hapus baris" onClick={() => delRow(i)}>✕</button></td>
              </tr>); })}</tbody>
          </table></div>
          <p className="mut table-note">Jenis otomatis: Nomor SPD berawalan “KWH” = Kanwil, selain itu = Pusat. Semua kolom dapat diedit langsung. Perubahan akan digunakan saat mencetak.</p>
          <div className="output-heading"><div><h3>Dokumen keluaran</h3><p>Pilih format dokumen yang ingin dibuat.</p></div></div>
          <div className="output-group"><strong>Dokumen SPJ</strong><div className="row">
            <button disabled={busy || !cnt('kanwil')} onClick={() => gabungan('kanwil')}>Unduh gabungan Kanwil (.docx)</button>
            <button disabled={busy || !cnt('pusat')} onClick={() => gabungan('pusat')}>Unduh gabungan Pusat (.docx)</button>
            <button className="ghost" disabled={busy || !sel.length} onClick={perPegawai}>Unduh per pegawai (.zip)</button>
          </div></div>
          <div className="output-group"><strong>Dokumen pendukung</strong><div className="row">
            <button className="ghost" disabled={busy} onClick={() => lembar('nominatif')}>Unduh Nominatif (.docx)</button>
            <button className="ghost" disabled={busy} onClick={() => lembar('hadir')}>Unduh Daftar Hadir (.docx)</button>
          </div></div>
          <p className="mut">Nominatif dan Daftar Hadir memuat <b>semua {rows.length} baris</b> di tabel (bukan hanya yang dicentang). Daftar Hadir dibuat per hari kegiatan, jumlah peserta per halaman bisa diatur di bagian 2.</p>
        </section>
      )}

      {hist.length > 0 && (
        <section className="card" id="riwayat">
          <div className="section-heading"><div className="step-number">04</div><div><h2>Riwayat cetak</h2><p>Aktivitas pembuatan dokumen sebelumnya.</p></div></div>
          <table><tbody>{hist.map((h) => (
            <tr key={h.id}><td>{new Date(h.created_at).toLocaleString('id-ID')}</td><td>{h.filename}</td><td>{h.total} pegawai (Kanwil {h.kanwil}, Pusat {h.pusat})</td></tr>))}</tbody></table>
        </section>
      )}
      <footer className="app-footer">SPJ Fullboard <span>•</span> Workspace Pengelolaan Dokumen</footer>
      </div>
    </main>
  );
}
