import { db, ensureTables } from '@/lib/db';

export const runtime = 'nodejs';

const err = (error: string, status = 400) => Response.json({ error }, { status });
const noDb = () => err('DATABASE_URL belum diisi');

export async function GET(req: Request) {
  const sql = db();
  if (!sql) return Response.json({ rows: [] });
  try {
    await ensureTables(sql);
    const id = new URL(req.url).searchParams.get('id');
    if (id) {
      const r = await sql`SELECT id, name, data FROM spj_datasets WHERE id = ${+id}`;
      return r[0] ? Response.json(r[0]) : err('Tidak ditemukan', 404);
    }
    return Response.json({ rows: await sql`SELECT id, name, jsonb_array_length(data) AS jumlah, updated_at FROM spj_datasets ORDER BY updated_at DESC LIMIT 50` });
  } catch { return err('Database tidak dapat diakses', 500); }
}

export async function POST(req: Request) {
  const sql = db(); if (!sql) return noDb();
  const { name, rows } = await req.json().catch(() => ({}));
  if (!Array.isArray(rows)) return err('Data tidak valid');
  try {
    await ensureTables(sql);
    const r = await sql`INSERT INTO spj_datasets (name, data) VALUES (${String(name || 'Tanpa nama')}, ${JSON.stringify(rows)}::jsonb) RETURNING id`;
    return Response.json({ id: r[0].id });
  } catch { return err('Gagal menyimpan ke database', 500); }
}

export async function PUT(req: Request) {
  const sql = db(); if (!sql) return noDb();
  const { id, name, rows } = await req.json().catch(() => ({}));
  if (!Array.isArray(rows) || !Number.isFinite(+id)) return err('Data tidak valid');
  try {
    await ensureTables(sql);
    await sql`UPDATE spj_datasets SET name = ${String(name || 'Tanpa nama')}, data = ${JSON.stringify(rows)}::jsonb, updated_at = now() WHERE id = ${+id}`;
    return Response.json({ id });
  } catch { return err('Gagal menyimpan ke database', 500); }
}

export async function DELETE(req: Request) {
  const sql = db(); if (!sql) return noDb();
  const id = +(new URL(req.url).searchParams.get('id') ?? NaN);
  if (!Number.isFinite(id)) return err('ID tidak valid');
  try {
    await ensureTables(sql);
    await sql`DELETE FROM spj_datasets WHERE id = ${id}`;
    return Response.json({ ok: true });
  } catch { return err('Gagal menghapus', 500); }
}
