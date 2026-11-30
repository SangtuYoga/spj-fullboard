"""Ubah template mail-merge Word (MERGEFIELD) menjadi template berpenanda {{Nama}}.
Pakai: python make_templates.py <in.docx> <out.docx>"""
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zin = zipfile.ZipFile(src)
x = zin.read('word/document.xml').decode('utf8')

RUN = re.compile(r'<w:r\b[^>]*>.*?</w:r>', re.S)
out, last, depth, start, names, rpr = [], 0, 0, None, [], ''
for m in RUN.finditer(x):
    r = m.group(0)
    kinds = re.findall(r'w:fldCharType="(begin|separate|end)"', r)
    if depth == 0 and 'begin' not in kinds:
        continue
    for k in kinds:
        if k == 'begin':
            if depth == 0:
                start = m.start()
                names = []
                mm = re.search(r'<w:rPr>.*?</w:rPr>', r, re.S)
                rpr = re.sub(r'<w:noProof/>', '', mm.group(0)) if mm else ''
            depth += 1
        elif k == 'end':
            depth -= 1
    names += re.findall(r'MERGEFIELD\s+([A-Za-z0-9_]+)', ''.join(re.findall(r'<w:instrText[^>]*>([^<]*)</w:instrText>', r)))
    if depth == 0 and start is not None:
        span = x[start:m.end()]
        assert '</w:p>' not in span, 'field melintasi paragraf'
        out.append(x[last:start])
        if names:
            out.append(f'<w:r>{rpr}<w:t xml:space="preserve">{{{{{names[0]}}}}}</w:t></w:r>')
        else:
            out.append(span)
        last = m.end(); start = None
out.append(x[last:])
x = ''.join(out)

# nilai tetap -> penanda yang bisa diatur di halaman Pengaturan
lit = {
  'FILIPUS NERI BURI SILI': '{{PPK_Nama}}', '198205262006041001': '{{PPK_NIP}}',
  'TAUFIQ HIDAYAT': '{{Bendahara_Nama}}', '199206072017121001': '{{Bendahara_NIP}}',
}
KEG = 'Rekonsiliasi dan Pemutakhiran Data Laporan Keuangan dan BMN Kementerian Hak Asasi Manusia Semester I Tahun Anggaran 2026 Tingkat Satuan Kerja'
AKUN = '7868.EBA.994.002.O.524119'

def swap(p, lit, ph):
    """Ganti teks yang terpecah di beberapa run dalam satu paragraf."""
    ts = list(re.finditer(r'(<w:t(?: [^>]*)?>)([^<]*)(</w:t>)', p))
    full = ''.join(m.group(2) for m in ts)
    i = full.find(lit)
    if i < 0: return p, 0
    j, pos, new, placed = i + len(lit), 0, [], False
    for m in ts:
        t = m.group(2); a, b = pos, pos + len(t); pos = b
        if b <= i or a >= j: new.append(t); continue
        pre = t[:max(0, i - a)]; post = t[j - a:] if j < b else ''
        new.append(pre + ('' if placed else ph) + post); placed = True
    out, last = [], 0
    for m, nt in zip(ts, new):
        out.append(p[last:m.start()])
        out.append(('<w:t xml:space="preserve">' if nt != m.group(2) else m.group(1)) + nt + m.group(3)); last = m.end()
    out.append(p[last:])
    q = ''.join(out)
    q2, c = swap(q, lit, ph)          # kemunculan berikutnya di paragraf yang sama
    return q2, 1 + c

def swap_all(x, lit, ph):
    n = [0]
    def f(m):
        p, c = swap(m.group(0), lit, ph); n[0] += c; return p
    x = re.sub(r'<w:p\b[^>]*>.*?</w:p>', f, x, flags=re.S)
    print(f'{ph}: {n[0]} paragraf')
    return x

x = swap_all(x, KEG, '{{Kegiatan}}')
x = swap_all(x, '7 \u2013 10 Juli 2026', '{{Rentang}}')
x = swap_all(x, '7 - 10 Juli 2026', '{{RentangH}}')
x = swap_all(x, 'Selasa, 7 Juli 2026', '{{TglBerangkat}}')
x = swap_all(x, 'Jumat, 10 Juli 2026', '{{TglKembali}}')
x = swap_all(x, '4 (empat) hari', '{{Lama}}')
x = swap_all(x, 'Mercure Alam Sutera, Tangerang', '{{Lokasi}}')
x = swap_all(x, '10 Juli 2026', '{{TglSelesai}}')
x = swap_all(x, 'Jakarta, {{TglSelesai}}', '{{TempatTtd}}, {{TglSelesai}}')
x = swap_all(x, AKUN, '{{Akun}}')

# "Dikeluarkan di : Jakarta" pada SPD -> kota yang sama dengan tanda tangan
paras = list(re.finditer(r'<w:p\b[^>]*>.*?</w:p>', x, re.S))
ptxt = lambda m: ''.join(re.findall(r'<w:t(?: [^>]*)?>([^<]*)</w:t>', m.group(0)))
k = [i for i, m in enumerate(paras) if ptxt(m).strip() == 'Dikeluarkan di'][0]
j = [i for i in range(k + 1, k + 5) if ptxt(paras[i]).strip() == 'Jakarta'][0]
m = paras[j]
x = x[:m.start()] + swap(m.group(0), 'Jakarta', '{{TempatTtd}}')[0] + x[m.end():]
print('{{TempatTtd}} Dikeluarkan di: 1 paragraf')

for a, b in lit.items():
    n = x.count(a)
    print(f'{a!r}: {n}x')
    x = x.replace(a, b)

print('sisa MERGEFIELD:', x.count('MERGEFIELD'), '| penanda:', sorted(set(re.findall(r'\{\{(\w+)\}\}', x))))

zout = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zin.infolist():
    if it.filename.endswith('/'): continue
    data = zin.read(it.filename)
    if it.filename == 'word/document.xml': data = x.encode('utf8')
    elif it.filename == 'word/settings.xml':
        data = re.sub(rb'<w:mailMerge>.*?</w:mailMerge>', b'', data, flags=re.S)
        data = re.sub(rb'<w:attachedTemplate[^>]*/>', b'', data)
    elif it.filename == 'word/_rels/settings.xml.rels':
        data = re.sub(rb'<Relationship [^>]*mailMergeSource[^>]*/>', b'', data)
    zout.writestr(it.filename, data)
zout.close()
