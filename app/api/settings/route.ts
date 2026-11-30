import { db, ensureTables } from '@/lib/db';
import { DEFAULT_SETTINGS } from '@/lib/calc';

export const runtime = 'nodejs';

export async function GET() {
  const sql = db();
  if (!sql) return Response.json({ db: false, settings: DEFAULT_SETTINGS });
  try {
    await ensureTables(sql);
    const rows = await sql`SELECT data FROM spj_settings WHERE id = 1`;
    return Response.json({ db: true, settings: { ...DEFAULT_SETTINGS, ...(rows[0]?.data ?? {}) } });
  } catch {
    return Response.json({ db: false, settings: DEFAULT_SETTINGS });
  }
}

export async function PUT(req: Request) {
  const sql = db();
  if (!sql) return Response.json({ ok: false, error: 'DATABASE_URL belum diisi' }, { status: 400 });
  const s = await req.json();
  const data = {
    ppkNama: String(s.ppkNama ?? ''), ppkNip: String(s.ppkNip ?? ''),
    bendaharaNama: String(s.bendaharaNama ?? ''), bendaharaNip: String(s.bendaharaNip ?? ''),
    kegiatan: String(s.kegiatan ?? ''), akun: String(s.akun ?? ''),
    tglMulai: String(s.tglMulai ?? ''), tglSelesai: String(s.tglSelesai ?? ''), lokasi: String(s.lokasi ?? ''),
    tempatBerangkat: String(s.tempatBerangkat ?? ''),
    hadirPerHalaman: Math.min(30, Math.max(5, Math.round(Number(s.hadirPerHalaman)) || 15)),
    ...Object.fromEntries(['suratPerintah', 'suratKeputusan', 'uraianPok', 'pelaksanaNama', 'pelaksanaNip', 'hadirNama', 'hadirNip'].map((k) => [k, String(s[k] ?? '')])),
  };
  await ensureTables(sql);
  await sql`INSERT INTO spj_settings (id, data) VALUES (1, ${JSON.stringify(data)}::jsonb)
            ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`;
  return Response.json({ ok: true });
}
