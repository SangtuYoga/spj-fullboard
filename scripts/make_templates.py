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
  '7868.EBA.994.002.O.524119': '{{Akun}}',
}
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
