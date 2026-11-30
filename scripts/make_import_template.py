"""Buat public/templates/template_import_spj.xlsx (struktur sama dengan sheet SPJ pada basis rekon)."""
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter as L

wb = openpyxl.Workbook()
ws = wb.active; ws.title = 'SPJ'
top = ['No', 'Nomor SPD', 'Nama Pegawai', 'NIP', 'Pangkat dan Gol', 'Jabatan', 'Instansi', 'Tingkat Biaya',
       'Hotel/ Peginapan', None, None, 'Uang Harian', None, None, 'Transport', None, None, 'Total', 'Terbilang', 'diterima pegawai', 'tgl SP', 'Riil']
sub = {9: 'Jumlah Hari Hotel', 10: 'Hotel Perhari', 11: 'Total Hotel', 12: 'Jumlah Hari Keg', 13: 'UH Perhari', 14: 'Total UH',
       15: 'Jumlah Transport', 16: 'Transport Perhari', 17: 'Total Transport'}
for c, v in enumerate(top, 1): ws.cell(1, c, v)
for c, v in sub.items(): ws.cell(2, c, v)
for a in ['A1:A2', 'B1:B2', 'C1:C2', 'D1:D2', 'E1:E2', 'F1:F2', 'G1:G2', 'H1:H2', 'I1:K1', 'L1:N1', 'O1:Q1', 'R1:R2', 'S1:S2', 'T1:T2', 'U1:U2', 'V1:V2']:
    ws.merge_cells(a)
thin = Side(style='thin', color='999999'); box = Border(left=thin, right=thin, top=thin, bottom=thin)
fill = PatternFill('solid', fgColor='DCE6F1'); inp = PatternFill('solid', fgColor='FFF9DB')
for r in (1, 2):
    for c in range(1, 23):
        x = ws.cell(r, c); x.font = Font(bold=True); x.fill = fill; x.border = box
        x.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)

ex = [  # contoh fiktif
    [1, 'KWH.1-KU.04.01-100', 'Contoh Pegawai Kanwil', '199001012015011001', 'Penata (III/c)', 'Pengelola Barang Milik Negara', 'Jawa Barat', 'C', 0, 0, None, 4, 130000, None, 0, 258000, None, None, None, None, '6 Juli 2026', None],
    [2, 'SEK.1-RT.03.01-200', 'Contoh Pegawai Pusat', '198505052010122001', 'Penata Muda (III/a)', 'Analis Keuangan', 'Sekretariat Jenderal', 'C', 0, 0, None, 4, 130000, None, 2, 258000, None, None, None, None, '7 Juli 2026', None],
]
for i, row in enumerate(ex):
    r = 3 + i
    for c, v in enumerate(row, 1):
        x = ws.cell(r, c, v); x.border = box
    ws.cell(r, 11, f'=I{r}*J{r}'); ws.cell(r, 14, f'=L{r}*M{r}'); ws.cell(r, 17, f'=O{r}*P{r}')
    ws.cell(r, 18, f'=N{r}+Q{r}'); ws.cell(r, 20, f'=N{r}+Q{r}')
    for c in (2, 3, 4, 5, 6, 7, 8, 12, 13, 15, 16, 21): ws.cell(r, c).fill = inp
    for c in (13, 16, 11, 14, 17, 18, 20): ws.cell(r, c).number_format = '#,##0'
for c, w in zip(range(1, 23), [5, 24, 34, 22, 26, 40, 28, 9, 12, 13, 13, 12, 12, 13, 12, 14, 14, 14, 24, 15, 14, 14]):
    ws.column_dimensions[L(c)].width = w
ws.freeze_panes = 'D3'

p = wb.create_sheet('Petunjuk')
rows = [
    ('Petunjuk pengisian', ''),
    ('', ''),
    ('Sheet yang dibaca', 'Sheet bernama "SPJ". Data dimulai dari baris 3; baris 1–2 adalah judul kolom (jangan dihapus atau digeser).'),
    ('Kolom wajib diisi', 'B Nomor SPD, C Nama Pegawai, D NIP, E Pangkat dan Gol, F Jabatan, G Instansi, H Tingkat Biaya, L Jumlah Hari Keg, M UH Perhari, O Jumlah Transport, P Transport Perhari, U tgl SP (sel berwarna kuning).'),
    ('Kanwil atau Pusat', 'Nomor SPD berawalan "KWH" dianggap Kanwil, selain itu Pusat. Bisa diubah di halaman web.'),
    ('Baris tanpa Nomor SPD', 'Tidak dicetak secara bawaan.'),
    ('Dihitung otomatis', 'Total UH, Total Transport, Total, Terbilang, dan Riil dihitung ulang oleh aplikasi dari kolom Hari, UH, dan Transport; isi kolom-kolom itu di Excel tidak dipakai.'),
    ('NIP / pangkat kosong', 'Isi dengan tanda "-".'),
    ('tgl SP', 'Tulis sebagai teks, misalnya 6 Juli 2026, atau sebagai tanggal Excel biasa.'),
    ('Format file', '.xlsx atau .xlsm. Dua baris contoh di sheet SPJ bersifat fiktif; hapus sebelum dipakai.'),
]
for i, (a, b) in enumerate(rows, 1):
    p.cell(i, 1, a).font = Font(bold=True, size=14 if i == 1 else 11); p.cell(i, 2, b).alignment = Alignment(wrap_text=True, vertical='top')
    p.cell(i, 1).alignment = Alignment(vertical='top')
p.column_dimensions['A'].width = 24; p.column_dimensions['B'].width = 110
wb.save('public/templates/template_import_spj.xlsx')
