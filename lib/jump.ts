import type { MouseEvent } from 'react';

/** Gulir ke bagian halaman tanpa menambahkan "#id" di alamat browser. Dipakai sebagai onClick tautan internal. */
export function jump(e: MouseEvent, id: string) {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
