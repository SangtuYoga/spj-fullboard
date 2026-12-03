import {
  AlignmentType, BorderStyle, Document, HeightRule, Paragraph, ShadingType, Table, TableCell, TableLayoutType,
  TableRow, TextRun, VerticalAlign, WidthType, PageOrientation,
} from 'docx';
import { amounts, eachDay, gol, kota, rentang, rp, terbilang, tglHari, tglId, type Rec, type Settings } from './calc';

const FONT = 'Arial';
const L = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const BOX = { top: L, bottom: L, left: L, right: L };
const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NOBOX = { top: NONE, bottom: NONE, left: NONE, right: NONE };
let KEEP = false; // true = paragraf dalam sel ikut keepNext (agar jumlah + tanda tangan tidak terpisah halaman)
const dxa = (n: number) => ({ size: n, type: WidthType.DXA });

type O = { bold?: boolean; italics?: boolean; size?: number; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; keepNext?: boolean; before?: number; after?: number; indent?: number };
const run = (t: string, o: O = {}) => new TextRun({ text: t, font: FONT, size: o.size ?? 16, bold: o.bold, italics: o.italics });
const para = (t: string, o: O = {}) =>
  new Paragraph({ alignment: o.align, keepNext: o.keepNext, spacing: { before: o.before ?? 0, after: o.after ?? 0 }, indent: o.indent ? { left: o.indent } : undefined, children: [run(t, o)] });

type C = O & { span?: number; rowSpan?: number; shade?: boolean; valign?: 'c' | 't' };
const cell = (t: string, w: number, o: C = {}) =>
  new TableCell({
    width: dxa(w), columnSpan: o.span, rowSpan: o.rowSpan, borders: BOX,
    verticalAlign: o.valign === 't' ? VerticalAlign.TOP : VerticalAlign.CENTER,
    shading: o.shade ? { type: ShadingType.CLEAR, fill: 'D9D9D9', color: 'auto' } : undefined,
    margins: { top: 25, bottom: 25, left: 50, right: 50 },
    children: [para(t, { ...o, keepNext: o.keepNext ?? KEEP })],
  });

/* ---------------------------------------------------------------- NOMINATIF */
export function buildNominatif(rows: Rec[], s: Settings): Document {
  // Kolom: 0 No, 1 Nama, 2 NIP, 3 Gol, 4 Jabatan, 5 Tujuan, 6 Jumlah Hari,
  //        7-11 Uang Harian (hari, x, tarif, =, jumlah), 12-16 Transport (jml, x, tarif, =, jumlah), 17 Jumlah
  const W = [380, 1830, 1750, 420, 2050, 1700, 760, 500, 260, 800, 260, 1020, 400, 260, 800, 260, 1020, 1150];
  const sum = (a: number, b: number) => W.slice(a, b).reduce((x, y) => x + y, 0);
  const c = AlignmentType.CENTER, r = AlignmentType.RIGHT;
  const H = { bold: true, shade: true, align: c } as const;
  const ROW_MIN = 430;
  const nom = (n: number) => (n > 0 ? rp(n) : '-'); // nominal 0 ditulis "-"

  const head = [
    new TableRow({ tableHeader: true, cantSplit: true, children: [
      cell('No', W[0], { ...H, rowSpan: 2 }), cell('Nama', W[1], { ...H, rowSpan: 2 }), cell('NIP', W[2], { ...H, rowSpan: 2 }),
      cell('Gol', W[3], { ...H, rowSpan: 2 }), cell('Jabatan', W[4], { ...H, rowSpan: 2 }), cell('Tujuan', W[5], { ...H, rowSpan: 2 }),
      cell('Jumlah Hari', W[6], { ...H, rowSpan: 2 }),
      cell('Uang Harian Fullboard', sum(7, 12), { ...H, span: 5 }), cell('Transport Dalam Kota', sum(12, 17), { ...H, span: 5 }),
      cell('Jumlah', W[17], { ...H, rowSpan: 2 }),
    ] }),
    new TableRow({ tableHeader: true, cantSplit: true, children: [
      cell('Hari', W[7], H), cell('', W[8], H), cell('Tarif', W[9], H), cell('', W[10], H), cell('Jumlah', W[11], H),
      cell('Jml', W[12], H), cell('', W[13], H), cell('Tarif', W[14], H), cell('', W[15], H), cell('Jumlah', W[16], H),
    ] }),
  ];

  let tUh = 0, tTr = 0;
  const body = rows.map((x, i) => {
    KEEP = i >= rows.length - 3;
    const a = amounts(x); tUh += a.uh; tTr += a.tr;
    // Tinggi minimum dua baris teks: baris berisi nama/jabatan pendek dan panjang tampil sama tinggi
    return new TableRow({ cantSplit: true, height: { value: ROW_MIN, rule: HeightRule.ATLEAST }, children: [
      cell(String(i + 1), W[0], { align: c }), cell(x.nama, W[1]), cell(x.nip || '-', W[2]), cell(gol(x.pangkat), W[3], { align: c }),
      cell(x.jabatan, W[4]), cell(s.lokasi.replace(/,\s*/g, ' - '), W[5]),
      cell(`${x.hari} Hari`, W[6], { align: c }),
      cell(String(x.hari), W[7], { align: c }), cell('x', W[8], { align: c }), cell(nom(x.uhPerHari), W[9], { align: r }),
      cell('=', W[10], { align: c }), cell(nom(a.uh), W[11], { align: r }),
      cell(String(x.jmlTransport), W[12], { align: c }), cell('x', W[13], { align: c }), cell(nom(x.transportPerHari), W[14], { align: r }),
      cell('=', W[15], { align: c }), cell(nom(a.tr), W[16], { align: r }),
      cell(nom(a.total), W[17], { align: r }),
    ] });
  });

  KEEP = true;
  const total = new TableRow({ cantSplit: true, children: [
    cell('JUMLAH', sum(0, 11), { bold: true, align: c, span: 11 }), cell(nom(tUh), W[11], { bold: true, align: r }),
    cell('', sum(12, 16), { span: 4 }), cell(nom(tTr), W[16], { bold: true, align: r }), cell(nom(tUh + tTr), W[17], { bold: true, align: r }),
  ] });
  const terb = new TableRow({ cantSplit: true, children: [
    cell(`Terbilang : ${terbilang(tUh + tTr)}`, sum(0, 18), { bold: true, italics: true, span: 18 }),
  ] });

  KEEP = false;
  const year = s.tglMulai.slice(0, 4);
  const uraian = s.uraianPok.split('\n').map((t) => t.trim()).filter(Boolean);
  const sign = (lines: string[], w: number) =>
    new TableCell({ width: dxa(w), borders: NOBOX, children: lines.map((t, i) => para(t, { align: c, keepNext: true, size: 18, bold: false, before: t === '' ? 0 : 0, after: 0 })) });
  const blank = ['', '', '', ''];
  const sigTable = new Table({
    width: dxa(15600), columnWidths: [5800, 4000, 5800], layout: TableLayoutType.FIXED, borders: { ...NOBOX, insideHorizontal: NONE, insideVertical: NONE },
    rows: [new TableRow({ cantSplit: true, children: [
      sign(['Mengetahui/ Menyetujui', 'Pejabat Pembuat Komitmen', ...blank, s.ppkNama, `NIP. ${s.ppkNip}`], 5800),
      sign([''], 4000),
      sign([`${kota(s.lokasi)}, ${tglId(s.tglSelesai)}`, 'Pelaksana Kegiatan', ...blank, s.pelaksanaNama, `NIP. ${s.pelaksanaNip}`], 5800),
    ] })],
  });

  return new Document({
    creator: 'SPJ Fullboard', title: 'Daftar Nominatif',
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE }, margin: { top: 850, bottom: 850, left: 567, right: 567 } } },
      children: [
        para(`Daftar Nominatif Fullboard Kegiatan ${s.kegiatan} tanggal ${rentang(s.tglMulai, s.tglSelesai, '-')} di ${s.lokasi}`, { bold: true, size: 22, align: c, after: 40 }),
        para(`Sesuai Surat Perintah Nomor : ${s.suratPerintah} & Surat Keputusan Nomor : ${s.suratKeputusan} Tahun ${year}`, { size: 20, align: c, after: 120 }),
        para(`Kode Akun : ${s.akun}`, { size: 18, align: r, after: 60 }),
        para('Uraian Kegiatan (Sesuai di POK) :', { bold: true, size: 18, after: 20 }),
        ...uraian.map((t) => para(`- ${t}`, { size: 18, indent: 200 })),
        para('', { size: 10, after: 60 }),
        new Table({ width: dxa(sum(0, 18)), columnWidths: W, layout: TableLayoutType.FIXED, rows: [...head, ...body, total, terb] }),
        para('', { size: 16, after: 160, keepNext: true }),
        sigTable,
      ],
    }],
  });
}

/* -------------------------------------------------------------- DAFTAR HADIR */
export function buildDaftarHadir(rows: Rec[], s: Settings, perPageIn?: number): Document {
  const perPage = Math.min(30, Math.max(5, Math.round(perPageIn ?? s.hadirPerHalaman) || 15));
  // tinggi baris menyesuaikan jumlah baris per halaman agar halaman (termasuk blok tanda tangan) tetap muat
  const rowH = Math.min(1100, Math.max(450, Math.floor(10600 / perPage)));
  const W = [600, 3000, 2700, 1800, 1800];
  const c = AlignmentType.CENTER;
  const days = eachDay(s.tglMulai, s.tglSelesai);
  const dots = '..................';
  const children: (Paragraph | Table)[] = [];
  let first = true;

  for (const day of days.length ? days : ['']) {
    for (let i = 0; i < rows.length; i += perPage) {
      const chunk = rows.slice(i, i + perPage);
      const pb = !first; first = false;
      children.push(
        new Paragraph({ pageBreakBefore: pb, alignment: c, spacing: { after: 60 }, children: [run('DAFTAR HADIR PESERTA', { bold: true, size: 28 })] }),
        para(s.kegiatan, { bold: true, size: 22, align: c }),
        ...(day ? [para(tglHari(day), { bold: true, size: 22, align: c })] : []),
        para(s.lokasi, { bold: true, size: 22, align: c, after: 160 }),
      );
      const H = { bold: true, shade: true, align: c, size: 20 } as const;
      const rowsT = [
        new TableRow({ tableHeader: true, height: { value: 420, rule: HeightRule.ATLEAST }, children: [
          cell('NO', W[0], H), cell('NAMA', W[1], H), cell('UNIT KERJA', W[2], H), cell('TANDA TANGAN', W[3] + W[4], { ...H, span: 2 }),
        ] }),
        ...chunk.map((x, k) => {
          const no = i + k + 1, odd = no % 2 === 1;
          return new TableRow({ cantSplit: true, height: { value: rowH, rule: HeightRule.ATLEAST }, children: [
            cell(String(no), W[0], { align: c, size: 20 }), cell(x.nama, W[1], { size: 20 }), cell(x.instansi, W[2], { size: 20 }),
            cell(odd ? `${no}  ${dots}` : '', W[3], { size: 20 }), cell(odd ? '' : `${no}  ${dots}`, W[4], { size: 20 }),
          ] });
        }),
      ];
      children.push(
        new Table({ width: dxa(W.reduce((a, b) => a + b, 0)), columnWidths: W, layout: TableLayoutType.FIXED, rows: rowsT }),
      );
      if (i + perPage >= rows.length) {   // tanda tangan hanya di lembar terakhir tiap hari
        const ind = W[0] + W[1] + W[2];
        children.push(
          para('', { size: 12, after: 200 }),
          para('Pelaksana Kegiatan', { size: 20, indent: ind, keepNext: true }),
          para('', { size: 20, keepNext: true }), para('', { size: 20, keepNext: true }), para('', { size: 20, keepNext: true }),
          para(s.hadirNama, { size: 20, indent: ind, keepNext: true }),
          para(`NIP. ${s.hadirNip}`, { size: 20, indent: ind }),
        );
      }
    }
  }
  return new Document({
    creator: 'SPJ Fullboard', title: 'Daftar Hadir Peserta',
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 850, bottom: 700, left: 1000, right: 1000 } } }, children }],
  });
}
