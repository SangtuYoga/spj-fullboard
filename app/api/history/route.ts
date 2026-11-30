import { db, ensureTables } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  const sql = db();
  if (!sql) return Response.json({ rows: [] });
  try {
    await ensureTables(sql);
    return Response.json({ rows: await sql`SELECT id, filename, total, kanwil, pusat, created_at FROM spj_batches ORDER BY id DESC LIMIT 10` });
  } catch { return Response.json({ rows: [] }); }
}

export async function POST(req: Request) {
  const sql = db();
  if (!sql) return Response.json({ ok: false });
  const b = await req.json();
  await ensureTables(sql);
  await sql`INSERT INTO spj_batches (filename, total, kanwil, pusat)
            VALUES (${String(b.filename ?? '')}, ${+b.total || 0}, ${+b.kanwil || 0}, ${+b.pusat || 0})`;
  return Response.json({ ok: true });
}
