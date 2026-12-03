import { store } from '@/lib/store';

export const runtime = 'nodejs';

const err = (error: string, status = 400) => Response.json({ error }, { status });
const noStore = () => err('Penyimpanan belum tersedia');

export async function GET(req: Request) {
  const st = store();
  if (!st) return Response.json({ rows: [] });
  try {
    const id = new URL(req.url).searchParams.get('id');
    if (id) {
      const r = await st.getDataset(+id);
      return r ? Response.json(r) : err('Tidak ditemukan', 404);
    }
    return Response.json({ rows: await st.listDatasets() });
  } catch { return err('Penyimpanan tidak dapat diakses', 500); }
}

export async function POST(req: Request) {
  const st = store(); if (!st) return noStore();
  const { name, rows } = await req.json().catch(() => ({}));
  if (!Array.isArray(rows)) return err('Data tidak valid');
  try {
    return Response.json({ id: await st.createDataset(String(name || 'Tanpa nama'), rows) });
  } catch { return err('Gagal menyimpan data', 500); }
}

export async function PUT(req: Request) {
  const st = store(); if (!st) return noStore();
  const { id, name, rows } = await req.json().catch(() => ({}));
  if (!Array.isArray(rows) || !Number.isFinite(+id)) return err('Data tidak valid');
  try {
    await st.updateDataset(+id, String(name || 'Tanpa nama'), rows);
    return Response.json({ id });
  } catch { return err('Gagal menyimpan data', 500); }
}

export async function DELETE(req: Request) {
  const st = store(); if (!st) return noStore();
  const id = +(new URL(req.url).searchParams.get('id') ?? NaN);
  if (!Number.isFinite(id)) return err('ID tidak valid');
  try {
    await st.deleteDataset(id);
    return Response.json({ ok: true });
  } catch { return err('Gagal menghapus', 500); }
}
