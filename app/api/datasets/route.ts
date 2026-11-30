import { db, ensureTables } from '@/lib/db';

export const runtime = 'nodejs';

const no = () => Response.json({ error: 'DATABASE_URL belum diisi' }, { status: 400 });

export async function GET(req: Request) {
  const sql = db();
  if (!sql) return Response.json({ rows: [] });
  await ensureTables(sql);
  const id = new URL(req.url).searchParams.get('id');
  if (id) {
    const r = await sql`SELECT id, name, data FROM spj_datasets WHERE id = ${+id}`;
    return r[0] ? Response.json(r[0]) : Response.json({ error: 'Tidak ditemukan' }, { status: 404 });
  }
  return Response.json({ rows: await sql`SELECT id, name, jsonb_array_length(data) AS jumlah, updated_at FROM spj_datasets ORDER BY updated_at DESC LIMIT 50` });
}

export async function POST(req: Request) {
  const sql = db(); if (!sql) return no();
  const { name, rows } = await req.json();
  await ensureTables(sql);
  const r = await sql`INSERT INTO spj_datasets (name, data) VALUES (${String(name || 'Tanpa nama')}, ${JSON.stringify(rows)}::jsonb) RETURNING id`;
  return Response.json({ id: r[0].id });
}

export async function PUT(req: Request) {
  const sql = db(); if (!sql) return no();
  const { id, name, rows } = await req.json();
  await ensureTables(sql);
  await sql`UPDATE spj_datasets SET name = ${String(name || 'Tanpa nama')}, data = ${JSON.stringify(rows)}::jsonb, updated_at = now() WHERE id = ${+id}`;
  return Response.json({ id });
}

export async function DELETE(req: Request) {
  const sql = db(); if (!sql) return no();
  await ensureTables(sql);
  await sql`DELETE FROM spj_datasets WHERE id = ${+new URL(req.url).searchParams.get('id')!}`;
  return Response.json({ ok: true });
}
