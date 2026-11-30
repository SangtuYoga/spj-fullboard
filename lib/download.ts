/** Unduh data sebagai file di browser */
export function save(data: Uint8Array | Blob, name: string) {
  const blob = data instanceof Blob ? data : new Blob([data as BlobPart]);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** Buang karakter yang tidak boleh ada di nama file */
export const safe = (s: string) => s.replace(/[\\/:*?"<>|]+/g, '').trim();

export const EXT = /\.xls[xm]?$/i;
/** Nama dasar file tanpa ekstensi, dipakai sebagai akhiran nama dokumen */
export const baseName = (fileName: string) => safe(fileName.replace(EXT, '')) || 'basis_rekon';
