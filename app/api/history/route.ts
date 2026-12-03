import { store } from '@/lib/store';

export const runtime = 'nodejs';

export async function GET() {
  const st = store();
  if (!st) return Response.json({ rows: [] });
  try { return Response.json({ rows: await st.listHistory() }); }
  catch { return Response.json({ rows: [] }); }
}

export async function POST(req: Request) {
  const st = store();
  if (!st) return Response.json({ ok: false });
  const b = await req.json().catch(() => ({}));
  try {
    await st.addHistory({ filename: String(b.filename ?? ''), total: +b.total || 0, kanwil: +b.kanwil || 0, pusat: +b.pusat || 0 });
    return Response.json({ ok: true });
  } catch { return Response.json({ ok: false }); }
}
