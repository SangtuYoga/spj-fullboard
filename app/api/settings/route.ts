import { DEFAULT_SETTINGS, type Settings } from '@/lib/calc';
import { store } from '@/lib/store';

export const runtime = 'nodejs';

export async function GET() {
  const st = store();
  if (!st) return Response.json({ db: false, storage: null, settings: DEFAULT_SETTINGS });
  try {
    const saved = await st.getSettings();
    return Response.json({ db: true, storage: st.kind, settings: { ...DEFAULT_SETTINGS, ...(saved ?? {}) } });
  } catch {
    return Response.json({ db: false, storage: null, settings: DEFAULT_SETTINGS });
  }
}

export async function PUT(req: Request) {
  const st = store();
  if (!st) return Response.json({ ok: false, error: 'Penyimpanan belum tersedia' }, { status: 400 });
  const s = await req.json().catch(() => ({}));
  const data: Settings = {
    ...DEFAULT_SETTINGS,
    ppkNama: String(s.ppkNama ?? ''), ppkNip: String(s.ppkNip ?? ''),
    bendaharaNama: String(s.bendaharaNama ?? ''), bendaharaNip: String(s.bendaharaNip ?? ''),
    kegiatan: String(s.kegiatan ?? ''), akun: String(s.akun ?? ''),
    tglMulai: String(s.tglMulai ?? ''), tglSelesai: String(s.tglSelesai ?? ''), lokasi: String(s.lokasi ?? ''),
    tempatBerangkat: String(s.tempatBerangkat ?? ''),
    hadirPerHalaman: Math.min(30, Math.max(5, Math.round(Number(s.hadirPerHalaman)) || 15)),
    ...Object.fromEntries(['suratPerintah', 'suratKeputusan', 'uraianPok', 'pelaksanaNama', 'pelaksanaNip', 'hadirNama', 'hadirNip'].map((k) => [k, String(s[k] ?? '')])),
  };
  try {
    await st.putSettings(data);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, error: 'Pengaturan gagal disimpan' }, { status: 500 });
  }
}
