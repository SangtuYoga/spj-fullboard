/**
 * Pembuatan dokumen Word. Modul ini berat (jszip + docx), jadi hanya dimuat lewat
 * `await import('@/lib/generate')` saat tombol cetak ditekan, bukan saat halaman dibuka.
 */
import JSZip from 'jszip';
import { values, type Kategori, type Settings } from './calc';
import { loadTemplate, mergedDocx, singleDocx, type Tpl } from './merge';
import { safe } from './download';
import type { Row } from './rows';

export interface Output { data: Uint8Array | Blob; name: string }
type Progress = (text: string) => void;

export const LABEL: Record<Kategori, string> = { kanwil: 'Kanwil', pusat: 'Pusat' };
const CHUNK = 50; // maksimal pegawai per file gabungan agar Word tetap ringan
const tick = () => new Promise((r) => setTimeout(r)); // beri kesempatan UI menggambar ulang

// Template hanya diunduh sekali per sesi
const buffers: Partial<Record<Kategori, Promise<ArrayBuffer>>> = {};
async function template(k: Kategori): Promise<Tpl> {
  buffers[k] ??= fetch(`/templates/${k}.docx`).then((r) => {
    if (!r.ok) throw new Error(`Template ${k}.docx tidak ditemukan`);
    return r.arrayBuffer();
  });
  return loadTemplate(await buffers[k]!);
}

/** Satu file .docx (atau .zip bila > CHUNK pegawai) berisi semua pegawai satu kategori */
export async function gabungan(k: Kategori, list: Row[], s: Settings, base: string, progress: Progress): Promise<Output> {
  const t = await template(k);
  const files: [string, Uint8Array][] = [];
  for (let i = 0; i < list.length; i += CHUNK) {
    progress(`Menyusun ${LABEL[k]} ${i + 1}–${Math.min(i + CHUNK, list.length)} dari ${list.length}…`);
    await tick();
    const part = list.slice(i, i + CHUNK);
    files.push([`SPJ ${LABEL[k]} ${files.length + 1}.docx`, await mergedDocx(t, part.map((r) => values(r, s)))]);
  }
  if (files.length === 1) return { data: files[0][1], name: `SPJ ${LABEL[k]} - ${base}.docx` };
  const z = new JSZip();
  files.forEach(([n, b]) => z.file(n, b));
  return { data: await z.generateAsync({ type: 'blob' }), name: `SPJ ${LABEL[k]} - ${base}.zip` };
}

/** Satu .docx per pegawai, dikemas dalam .zip dan dipisah folder Kanwil / Pusat */
export async function perPegawai(list: Row[], s: Settings, base: string, progress: Progress): Promise<Output> {
  const z = new JSZip();
  const t = { kanwil: await template('kanwil'), pusat: await template('pusat') };
  for (let i = 0; i < list.length; i++) {
    const r = list[i];
    progress(`Membuat dokumen ${i + 1}/${list.length}: ${r.nama}`);
    await tick();
    z.folder(LABEL[r.kategori])!.file(`${String(r.no).padStart(3, '0')} - ${safe(r.nama)}.docx`, await singleDocx(t[r.kategori], values(r, s)));
  }
  return { data: await z.generateAsync({ type: 'blob' }), name: `SPJ per pegawai - ${base}.zip` };
}

/** Nominatif atau Daftar Hadir (dibangun dengan library docx, bukan template) */
export async function lembar(kind: 'nominatif' | 'hadir', rows: Row[], s: Settings, base: string): Promise<Output> {
  const [{ Packer }, m] = await Promise.all([import('docx'), import('./lembar')]);
  const doc = kind === 'nominatif' ? m.buildNominatif(rows, s) : m.buildDaftarHadir(rows, s);
  return { data: await Packer.toBlob(doc), name: `${kind === 'nominatif' ? 'Nominatif' : 'Daftar Hadir'} - ${base}.docx` };
}
