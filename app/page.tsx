'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { DEFAULT_SETTINGS, amounts, values, rp, type Kategori, type Rec, type Settings } from '@/lib/calc';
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
  const tpl = useRef<Partial<Record<Kategori, ArrayBuffer>>>({});

  const loadHist = () => fetch('/api/history').then((r) => r.json()).then((d) => setHist(d.rows ?? [])).catch(() => {});
  useEffect(() => {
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
    setFileName(f.name);
    setRows((d.records as Rec[]).map((r) => ({ ...r, ikut: !!r.nomorSpd })));
    setMsg(`Terbaca ${d.records.length} baris dari sheet "${d.sheet}".`);
  }

  async function tmpl(k: Kategori): Promise<Tpl> {
    if (!tpl.current[k]) tpl.current[k] = await (await fetch(`/templates/${k}.docx`)).arrayBuffer();
    return loadTemplate(tpl.current[k]!);
  }
  const base = () => safe(fileName.replace(/\.xlsx?$/i, '')) || 'basis_rekon';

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

  async function saveSettings() {
    const r = await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s) });
    setMsg(r.ok ? 'Pengaturan tersimpan di database.' : 'Pengaturan tidak tersimpan (DATABASE_URL belum diisi).');
  }
  const set = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: e.target.value });
  const patch = (i: number, p: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...p } : r)));

  return (
    <main>
      <h1>SPJ Kegiatan Fullboard</h1>
      <p className="sub">Unggah Excel basis rekon, lalu cetak Kwitansi, Daftar Pengeluaran Riil, Rincian Biaya, SPD, dan SPTJM dalam format Word.</p>

      <section className="card">
        <h2>1. Unggah Excel</h2>
        <label className={'drop' + (drag ? ' on' : '')} style={{ display: 'block' }}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) upload(f); }}>
          {fileName || 'Klik atau seret file basis_rekon.xlsx ke sini'}
          <input type="file" accept=".xlsx" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
        {err && <p className="err">{err}</p>}
        {!err && msg && <p className="mut">{msg}</p>}
      </section>

      <section className="card">
        <h2>2. Pejabat penandatangan</h2>
        <div className="grid">
          <div><label>Nama PPK</label><input type="text" value={s.ppkNama} onChange={set('ppkNama')} /></div>
          <div><label>NIP PPK</label><input type="text" value={s.ppkNip} onChange={set('ppkNip')} /></div>
          <div><label>Nama Bendahara Pengeluaran</label><input type="text" value={s.bendaharaNama} onChange={set('bendaharaNama')} /></div>
          <div><label>NIP Bendahara</label><input type="text" value={s.bendaharaNip} onChange={set('bendaharaNip')} /></div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="ghost" onClick={saveSettings} disabled={!dbOn}>Simpan ke database</button>
          <span className="mut">{dbOn ? 'Terhubung ke Neon.' : 'Database belum terhubung (opsional) — nilai tetap dipakai untuk sesi ini.'}</span>
        </div>
      </section>

      {rows.length > 0 && (
        <section className="card">
          <h2>3. Periksa data lalu cetak</h2>
          <div className="stats">
            <span className="pill">Dicetak: <b>{sel.length}</b></span>
            <span className="pill">Kanwil: <b>{cnt('kanwil')}</b></span>
            <span className="pill">Pusat: <b>{cnt('pusat')}</b></span>
            {noSpd > 0 && <span className="pill err">{noSpd} baris tanpa Nomor SPD (tidak dicetak)</span>}
          </div>
          <div className="tbl"><table>
            <thead><tr><th></th><th>No</th><th>Nama</th><th>Nomor SPD</th><th>Instansi</th><th>Jenis</th><th className="r">Uang harian</th><th className="r">Transport</th><th className="r">Total</th></tr></thead>
            <tbody>{rows.map((r, i) => { const a = amounts(r); return (
              <tr key={i} className={r.ikut ? '' : 'off'}>
                <td><input type="checkbox" checked={r.ikut} onChange={(e) => patch(i, { ikut: e.target.checked })} /></td>
                <td>{r.no}</td><td>{r.nama}</td><td>{r.nomorSpd || <span className="err">— kosong —</span>}</td><td>{r.instansi}</td>
                <td><select value={r.kategori} onChange={(e) => patch(i, { kategori: e.target.value as Kategori })}>
                  <option value="kanwil">Kanwil</option><option value="pusat">Pusat</option></select></td>
                <td className="r">{rp(a.uh)}</td><td className="r">{rp(a.tr)}</td><td className="r">{rp(a.total)}</td>
              </tr>); })}</tbody>
          </table></div>
          <p className="mut">Jenis otomatis: Nomor SPD berawalan “KWH” = Kanwil, selain itu = Pusat. Bisa diubah per baris.</p>
          <div className="row">
            <button disabled={busy || !cnt('kanwil')} onClick={() => gabungan('kanwil')}>Unduh gabungan Kanwil (.docx)</button>
            <button disabled={busy || !cnt('pusat')} onClick={() => gabungan('pusat')}>Unduh gabungan Pusat (.docx)</button>
            <button className="ghost" disabled={busy || !sel.length} onClick={perPegawai}>Unduh per pegawai (.zip)</button>
          </div>
        </section>
      )}

      {hist.length > 0 && (
        <section className="card">
          <h2>Riwayat cetak</h2>
          <table><tbody>{hist.map((h) => (
            <tr key={h.id}><td>{new Date(h.created_at).toLocaleString('id-ID')}</td><td>{h.filename}</td><td>{h.total} pegawai (Kanwil {h.kanwil}, Pusat {h.pusat})</td></tr>))}</tbody></table>
        </section>
      )}
    </main>
  );
}
