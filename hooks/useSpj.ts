'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, REQUIRED, REQUIRED_HADIR, REQUIRED_LEMBAR, REQUIRED_NOMINATIF, durasi, missing, type Kategori, type Rec, type Settings } from '@/lib/calc';
import { api } from '@/lib/api';
import { EXT, baseName, save } from '@/lib/download';
import type { Output } from '@/lib/generate';
import { blankRow, toRec, toRow, type Row } from '@/lib/rows';
import type { Confirm, DatasetInfo, HistoryItem, Notice } from '@/lib/types';

const XLSX_TYPE = { description: 'Excel', accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] } };
const hhmm = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Seluruh state dan aksi aplikasi. Komponen UI hanya menampilkan dan memanggil aksi ini. */
export function useSpj() {
  const [rows, setRows] = useState<Row[]>([]);
  const [fileName, setFileName] = useState('');
  const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
  const [dbOn, setDbOn] = useState(false); // ada penyimpanan (Neon atau file lokal)
  const [storage, setStorage] = useState<'neon' | 'local' | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [dialog, setDialog] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [hist, setHist] = useState<HistoryItem[]>([]);
  const [sets, setSets] = useState<DatasetInfo[]>([]);
  const [setId, setSetId] = useState<number | null>(null);
  const [setName, setSetName] = useState('');
  const [q, setQ] = useState('');
  // Penyimpanan Excel: dirty = ada perubahan tabel yang belum tersimpan ke file Excel
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState('');
  const [autoName, setAutoName] = useState(''); // nama file autosimpan ('' = mati)
  const autoHandle = useRef<any>(null);
  const skipDirty = useRef(true); // lewati perubahan yang berasal dari unggah / buka data
  const [canAutosave, setCanAutosave] = useState(false); // diisi setelah mount agar tidak beda dengan hasil server
  useEffect(() => setCanAutosave('showSaveFilePicker' in window), []);

  /** Frasa lokasi penyimpanan untuk pesan ke pengguna */
  const where = storage === 'local' ? 'di komputer ini' : 'di database';
  const ok = (text: string) => setNotice({ kind: 'ok', text });
  const fail = (text: string) => setNotice({ kind: 'error', text });

  /* ------------------------------------------------------------ muat awal */
  const loadHist = useCallback(() => api<{ rows?: HistoryItem[] }>('/api/history').then((r) => setHist(r.data.rows ?? [])).catch(() => {}), []);
  const loadSets = useCallback(() => api<{ rows?: DatasetInfo[] }>('/api/datasets').then((r) => setSets(r.data.rows ?? [])).catch(() => {}), []);
  useEffect(() => {
    loadSets();
    loadHist();
    api<{ settings: Settings; db: boolean; storage?: 'neon' | 'local' | null }>('/api/settings').then((r) => { setS(r.data.settings); setDbOn(r.data.db); setStorage(r.data.storage ?? null); }).catch(() => {});
  }, [loadSets, loadHist]);

  // Tandai tabel berubah (kecuali saat data baru dimuat)
  useEffect(() => {
    if (skipDirty.current) { skipDirty.current = false; return; }
    setDirty(true);
  }, [rows]);
  // Peringatkan bila halaman ditutup padahal ada perubahan yang belum disimpan ke Excel
  useEffect(() => {
    if (!dirty || !rows.length) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty, rows.length]);

  /* ------------------------------------------------------------ turunan */
  const sel = useMemo(() => rows.filter((r) => r.ikut), [rows]);
  const selKanwil = useMemo(() => sel.filter((r) => r.kategori === 'kanwil'), [sel]);
  const selPusat = useMemo(() => sel.filter((r) => r.kategori === 'pusat'), [sel]);
  const noSpd = useMemo(() => rows.filter((r) => !r.nomorSpd).length, [rows]);
  // Tempat berangkat di pengaturan hanya dipakai pegawai Pusat; bila yang dipilih semuanya Kanwil, tidak wajib
  const berangkatOpt = sel.length > 0 && selPusat.length === 0;
  const reqList = useMemo(() => (berangkatOpt ? REQUIRED.filter(([k]) => k !== 'tempatBerangkat') : REQUIRED), [berangkatOpt]);
  const missingReq = useMemo(() => missing(s, reqList), [s, reqList]);
  const missingLembar = useMemo(() => missing(s, REQUIRED_LEMBAR), [s]);
  // Nama + NIP pelaksana wajib: tanpa itu Nominatif / Daftar Hadir tidak boleh dicetak
  const missingNominatif = useMemo(() => missing(s, REQUIRED_NOMINATIF), [s]);
  const missingHadir = useMemo(() => missing(s, REQUIRED_HADIR), [s]);
  const lama = durasi(s.tglMulai, s.tglSelesai);
  const hariBeda = useMemo(() => (lama ? sel.filter((r) => r.hari !== lama).length : 0), [sel, lama]);
  const needle = q.trim().toLowerCase();
  const shown = useMemo(
    () => (needle ? rows.filter((r) => `${r.nama} ${r.nomorSpd} ${r.instansi}`.toLowerCase().includes(needle)) : rows),
    [rows, needle],
  );
  const settingsDone = missingReq.length === 0;
  const ready = sel.length > 0 && settingsDone;

  /* ------------------------------------------------------------ data peserta */
  const upload = useCallback(async (f: File) => {
    if (!EXT.test(f.name)) { fail('Gunakan file Excel berformat .xlsx atau .xlsm.'); return; }
    setBusy(true); setProgress('Membaca Excel…'); setNotice(null);
    try {
      const fd = new FormData(); fd.append('file', f);
      const res = await fetch('/api/parse', { method: 'POST', body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || `Gagal membaca file (kode ${res.status})`);
      setFileName(f.name); setSetId(null); setSetName(f.name.replace(EXT, ''));
      skipDirty.current = true; setDirty(false);
      setRows((d.records as Rec[]).map((r) => toRow(r)));
      ok(`Terbaca ${d.records.length} baris dari sheet "${d.sheet}".`);
    } catch (e) { fail(errText(e)); }
    setBusy(false); setProgress('');
  }, []);

  const patchRow = useCallback((id: string, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.uid === id ? { ...r, ...p } : r))), []);
  const deleteRow = useCallback((id: string) => setRows((rs) => rs.filter((r) => r.uid !== id)), []);
  const addRow = useCallback(() => setRows((rs) => [...rs, blankRow(rs)]), []);
  /** Centang / batalkan semua baris yang sedang tampil (sesuai pencarian) */
  const setAll = (v: boolean) => {
    const ids = new Set(shown.map((r) => r.uid));
    setRows((rs) => rs.map((r) => (ids.has(r.uid) ? { ...r, ikut: v } : r)));
  };

  /* ------------------------------------------------------------ data tersimpan (database) */
  async function saveData() {
    const name = setName || fileName || 'Tanpa nama';
    const r = await api<{ id: number }>('/api/datasets', setId ? 'PUT' : 'POST', { id: setId, name, rows: rows.map(toRec) });
    if (!r.ok) return fail((r.data as { error?: string }).error || 'Gagal menyimpan');
    setSetId(r.data.id); ok(`Data "${name}" tersimpan (${rows.length} baris).`); loadSets();
  }
  async function openData(id: number) {
    const r = await api<{ id: number; name: string; data: (Rec & { ikut?: boolean })[] }>('/api/datasets?id=' + id);
    if (!r.ok) return fail((r.data as { error?: string }).error || 'Gagal membuka data');
    skipDirty.current = true; setDirty(false);
    setRows(r.data.data.map(toRow)); setSetId(r.data.id); setSetName(r.data.name); setFileName(r.data.name);
    ok(`Dibuka: "${r.data.name}" (${r.data.data.length} baris).`);
    document.getElementById('periksa')?.scrollIntoView({ behavior: 'smooth' });
  }
  function deleteData(id: number) {
    const name = sets.find((d) => d.id === id)?.name;
    setDialog({
      title: 'Hapus data tersimpan?',
      text: `${name ? `“${name}” ` : 'Data ini '}akan dihapus ${where} dan tidak bisa dikembalikan.`,
      okLabel: 'Hapus', danger: true,
      onOk: async () => {
        const r = await api('/api/datasets?id=' + id, 'DELETE');
        if (!r.ok) return fail('Data tidak berhasil dihapus.');
        if (id === setId) setSetId(null);
        ok('Data tersimpan dihapus.');
        loadSets();
      },
    });
  }

  /* ------------------------------------------------------------ simpan ke Excel */
  /** Unduh data tabel saat ini sebagai file Excel (bisa diunggah lagi di langkah 1) */
  async function exportExcel() {
    setBusy(true); setProgress('Menyusun file Excel…');
    try {
      const { buildExcel } = await import('@/lib/exportXlsx');
      save(await buildExcel(rows), `${baseName(fileName)} - diperbarui.xlsx`);
      setDirty(false); setSavedAt(hhmm()); ok(`Excel tersimpan (${rows.length} baris).`);
    } catch (e) { fail('Gagal menyimpan Excel: ' + errText(e)); }
    setBusy(false); setProgress('');
  }
  async function writeAuto(h: any, list: Row[]) {
    const { buildExcel } = await import('@/lib/exportXlsx');
    const w = await h.createWritable();
    await w.write(await buildExcel(list));
    await w.close();
    setDirty(false); setSavedAt(hhmm());
  }
  /** Pilih file Excel sekali; setelahnya setiap perubahan tabel ditulis otomatis ke file itu (Chrome / Edge) */
  async function enableAutosave() {
    try {
      const h = await (window as any).showSaveFilePicker({ suggestedName: `${baseName(fileName)} - diperbarui.xlsx`, types: [XLSX_TYPE] });
      await writeAuto(h, rows);
      autoHandle.current = h; setAutoName(h.name); ok(`Autosimpan aktif: perubahan ditulis ke ${h.name}.`);
    } catch (e) { if ((e as Error)?.name !== 'AbortError') fail('Autosimpan gagal diaktifkan: ' + errText(e)); }
  }
  const disableAutosave = () => { autoHandle.current = null; setAutoName(''); };
  useEffect(() => {
    if (!autoName || !dirty || !rows.length) return;
    const t = setTimeout(() => {
      writeAuto(autoHandle.current, rows).catch((e) => { disableAutosave(); fail('Autosimpan berhenti: ' + errText(e)); });
    }, 1500); // tunggu sebentar agar tidak menulis di setiap ketukan
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, dirty, autoName]);

  /* ------------------------------------------------------------ pengaturan */
  const update = useCallback(<K extends keyof Settings>(k: K, v: Settings[K]) => setS((p) => ({ ...p, [k]: v })), []);
  /** Kosongkan semua isian pengaturan (juga yang tersimpan, bila ada penyimpanan) */
  function clearSettings() {
    setDialog({
      title: 'Kosongkan pengaturan?',
      text: 'Semua isian pengaturan dokumen akan dikosongkan.' + (dbOn ? ` Pengaturan yang tersimpan ${where} juga ikut dikosongkan.` : ''),
      okLabel: 'Kosongkan', danger: true,
      onOk: async () => {
        setS(DEFAULT_SETTINGS);
        if (dbOn) {
          const r = await api('/api/settings', 'PUT', DEFAULT_SETTINGS);
          if (!r.ok) return fail(`Isian dikosongkan, tetapi pengaturan yang tersimpan ${where} gagal dikosongkan.`);
        }
        ok('Pengaturan dikosongkan.');
      },
    });
  }
  async function saveSettings() {
    const r = await api('/api/settings', 'PUT', s);
    if (r.ok) ok(`Pengaturan tersimpan ${where}.`);
    else fail((r.data as { error?: string }).error === 'Penyimpanan belum tersedia' ? 'Pengaturan tidak tersimpan: penyimpanan belum tersedia (isi DATABASE_URL).' : 'Pengaturan gagal disimpan.');
  }

  /* ------------------------------------------------------------ cetak */
  async function run(job: () => Promise<{ out: Output; done: string; log?: { kanwil: number; pusat: number } }>) {
    setBusy(true); setNotice(null);
    try {
      const { out, done, log } = await job();
      save(out.data, out.name);
      ok(done);
      if (log) api('/api/history', 'POST', { filename: fileName, total: log.kanwil + log.pusat, ...log }).then(loadHist).catch(() => {});
    } catch (e) { fail('Gagal membuat dokumen: ' + errText(e)); }
    setBusy(false); setProgress('');
  }
  // Modul pembuat dokumen dimuat saat dibutuhkan agar halaman cepat terbuka
  const gen = () => import('@/lib/generate');

  const printGabungan = (k: Kategori) => run(async () => {
    const list = k === 'kanwil' ? selKanwil : selPusat;
    const g = await gen();
    const out = await g.gabungan(k, list, s, baseName(fileName), setProgress);
    return { out, done: `Selesai: ${list.length} pegawai ${g.LABEL[k]}.`, log: { kanwil: k === 'kanwil' ? list.length : 0, pusat: k === 'pusat' ? list.length : 0 } };
  });
  const printPerPegawai = () => run(async () => {
    const g = await gen();
    const out = await g.perPegawai(sel, s, baseName(fileName), setProgress);
    return { out, done: `Selesai: ${sel.length} dokumen.`, log: { kanwil: selKanwil.length, pusat: selPusat.length } };
  });
  const printLembar = (kind: 'nominatif' | 'hadir') => {
    const miss = kind === 'nominatif' ? missingNominatif : missingHadir;
    if (miss.length) {
      fail(`${kind === 'nominatif' ? 'Nominatif' : 'Daftar Hadir'} belum bisa dicetak. Lengkapi dulu: ${miss.map((m) => m.label).join(', ')}.`);
      document.getElementById(kind === 'nominatif' ? 'set-nominatif' : 'set-hadir')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return Promise.resolve();
    }
    return doLembar(kind);
  };
  const doLembar = (kind: 'nominatif' | 'hadir') => run(async () => {
    const g = await gen();
    setProgress(kind === 'nominatif' ? 'Menyusun Nominatif…' : 'Menyusun Daftar Hadir…');
    const out = await g.lembar(kind, rows, s, baseName(fileName));
    return { out, done: `Selesai: ${kind === 'nominatif' ? 'Nominatif' : 'Daftar Hadir'} untuk ${rows.length} peserta.` };
  });

  return {
    // state
    rows, fileName, s, dbOn, storage, notice, dialog, busy, progress, hist, sets, setId, setName, q, dirty, savedAt, autoName, canAutosave,
    // turunan
    sel, selKanwil, selPusat, noSpd, berangkatOpt, reqTotal: reqList.length, missingReq, missingLembar, missingNominatif, missingHadir, lama, hariBeda, shown, settingsDone, ready,
    // aksi
    setQ, setSetName, setNotice, setDialog, upload, patchRow, deleteRow, addRow, setAll,
    saveData, openData, deleteData, update, saveSettings, clearSettings, exportExcel, enableAutosave, disableAutosave, printGabungan, printPerPegawai, printLembar,
  };
}
export type Spj = ReturnType<typeof useSpj>;
