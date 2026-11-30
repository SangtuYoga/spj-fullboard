// Skrip uji manual: render Nominatif & Daftar Hadir dari file Excel lokal.
// Jalankan: npx tsx scripts/dev/render_lembar.ts (ubah path Excel di bawah sesuai file Anda)
import fs from 'fs';
import { execSync } from 'child_process';
import { Packer } from 'docx';
import { buildNominatif, buildDaftarHadir } from '../../lib/lembar';
import { DEFAULT_SETTINGS, type Rec } from '../../lib/calc';
const j = JSON.parse(execSync(`python3 -c "
import openpyxl,json
ws=openpyxl.load_workbook('/mnt/user-data/uploads/basis_rekon_1_2026.xlsx',data_only=True)['SPJ']
out=[]
for r in range(3,237):
  v=[ws.cell(r,c).value for c in range(1,23)]
  if v[2]: out.append(dict(no=len(out)+1,nomorSpd=v[1] or '',nama=str(v[2]).strip(),nip=str(v[3] or '').strip(),pangkat=str(v[4] or ''),jabatan=str(v[5] or ''),instansi=str(v[6] or ''),tingkat=str(v[7] or ''),hari=v[11] or 0,uhPerHari=v[12] or 0,jmlTransport=v[14] or 0,transportPerHari=v[15] or 0,tglSp='',kategori='pusat'))
print(json.dumps(out))"`, { maxBuffer: 1e8 }).toString()) as Rec[];
fs.writeFileSync('/tmp/nominatif.docx', await Packer.toBuffer(buildNominatif(j, DEFAULT_SETTINGS)));
fs.writeFileSync('/tmp/hadir.docx', await Packer.toBuffer(buildDaftarHadir(j, DEFAULT_SETTINGS)));
console.log('rows', j.length);
