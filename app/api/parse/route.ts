import ExcelJS from 'exceljs';
import type { Rec } from '@/lib/calc';

export const runtime = 'nodejs';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function val(c: ExcelJS.Cell): any {
  let v: any = c.value;
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    if ('result' in v) v = (v as any).result;
    else if ('richText' in v) v = (v as any).richText.map((t: any) => t.text).join('');
    else if ('text' in v) v = (v as any).text;
  }
  return v ?? '';
}
const str = (v: any) => (v instanceof Date ? `${v.getUTCDate()} ${BULAN[v.getUTCMonth()]} ${v.getUTCFullYear()}` : String(v ?? '').replace(/\s+/g, ' ').trim());
const num = (v: any) => (typeof v === 'number' ? v : Number(String(v).replace(/[^\d.-]/g, '')) || 0);

export async function POST(req: Request) {
  const file = (await req.formData().catch(() => null))?.get('file') as File | null;
  if (!file) return Response.json({ error: 'File belum dipilih' }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return Response.json({ error: 'File terlalu besar (maksimal 10 MB)' }, { status: 413 });
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(Buffer.from(await file.arrayBuffer()) as any); }
  catch { return Response.json({ error: 'File bukan .xlsx/.xlsm yang valid' }, { status: 400 }); }

  const ws = wb.getWorksheet('SPJ') ?? wb.worksheets[0];
  const head = (c: number) => str(val(ws.getRow(1).getCell(c))).toLowerCase();
  if (!head(2).includes('nomor spd') || !head(3).includes('nama')) {
    return Response.json({ error: 'Sheet "SPJ" tidak sesuai: kolom B harus "Nomor SPD" dan kolom C "Nama Pegawai".' }, { status: 400 });
  }
  const records: (Rec & { ikut?: boolean })[] = [];
  ws.eachRow({ includeEmpty: false }, (row, i) => {
    if (i < 3) return;
    const g = (c: number) => val(row.getCell(c));
    const nama = str(g(3));
    if (!nama) return;
    const nomorSpd = str(g(2));
    const ik = str(g(23)).toLowerCase(); // kolom W "Ikut Cetak" (ada bila file berasal dari ekspor aplikasi ini)
    records.push({
      ...(ik ? { ikut: /^(ya|y|1|true)$/.test(ik) } : {}),
      no: num(g(1)) || records.length + 1, nomorSpd, nama, nip: str(g(4)), pangkat: str(g(5)), jabatan: str(g(6)),
      instansi: str(g(7)), tingkat: str(g(8)), hari: num(g(12)), uhPerHari: num(g(13)),
      jmlTransport: num(g(15)), transportPerHari: num(g(16)), tglSp: str(g(21)),
      kategori: /^KWH/i.test(nomorSpd) ? 'kanwil' : 'pusat',
    });
  });
  return Response.json({ records, sheet: ws.name });
}
