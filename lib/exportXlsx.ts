/**
 * Ekspor data tabel (langkah 3) ke Excel dengan struktur yang sama seperti template impor,
 * jadi file hasilnya bisa langsung diunggah lagi. Kolom W "Ikut Cetak" menyimpan status centang.
 * Dimuat lewat `await import(...)` karena exceljs berukuran besar.
 */
import { amounts, terbilang } from './calc';
import type { Row } from './rows';

const TOP = ['No', 'Nomor SPD', 'Nama Pegawai', 'NIP', 'Pangkat dan Gol', 'Jabatan', 'Instansi', 'Tingkat Biaya',
  'Hotel/ Peginapan', null, null, 'Uang Harian', null, null, 'Transport', null, null, 'Total', 'Terbilang', 'diterima pegawai', 'tgl SP', 'Riil', 'Ikut Cetak'];
const SUB: Record<number, string> = { 9: 'Jumlah Hari Hotel', 10: 'Hotel Perhari', 11: 'Total Hotel', 12: 'Jumlah Hari Keg', 13: 'UH Perhari', 14: 'Total UH',
  15: 'Jumlah Transport', 16: 'Transport Perhari', 17: 'Total Transport' };
const WIDTH = [5, 24, 34, 22, 26, 40, 28, 9, 12, 13, 13, 12, 12, 13, 12, 14, 14, 14, 36, 15, 14, 36, 11];

export async function buildExcel(rows: Row[]): Promise<Blob> {
  const mod: any = await import('exceljs');
  const ExcelJS = mod.default ?? mod;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('SPJ', { views: [{ state: 'frozen', xSplit: 3, ySplit: 2 }] });

  TOP.forEach((v, i) => { if (v) ws.getCell(1, i + 1).value = v; });
  Object.entries(SUB).forEach(([c, v]) => { ws.getCell(2, +c).value = v; });
  for (const a of ['A1:A2', 'B1:B2', 'C1:C2', 'D1:D2', 'E1:E2', 'F1:F2', 'G1:G2', 'H1:H2', 'I1:K1', 'L1:N1', 'O1:Q1', 'R1:R2', 'S1:S2', 'T1:T2', 'U1:U2', 'V1:V2', 'W1:W2']) ws.mergeCells(a);
  for (const r of [1, 2]) for (let c = 1; c <= 23; c++) {
    const x = ws.getCell(r, c);
    x.font = { bold: true };
    x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCE6F1' } };
    x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  }

  rows.forEach((r, i) => {
    const a = amounts(r);
    const line = [r.no, r.nomorSpd, r.nama, r.nip, r.pangkat, r.jabatan, r.instansi, r.tingkat, 0, 0, 0, r.hari, r.uhPerHari, a.uh,
      r.jmlTransport, r.transportPerHari, a.tr, a.total, terbilang(a.total), a.total, r.tglSp, terbilang(a.tr), r.ikut ? 'Ya' : 'Tidak'];
    ws.addRow(line);
    const row = ws.getRow(3 + i);
    for (const c of [10, 11, 13, 14, 16, 17, 18, 20]) row.getCell(c).numFmt = '#,##0';
  });
  WIDTH.forEach((w, i) => { ws.getColumn(i + 1).width = w; });

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
