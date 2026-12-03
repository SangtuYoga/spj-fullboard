import type { MetadataRoute } from 'next';

/** Manifest PWA: nama dan ikon saat aplikasi dipasang ke layar utama / desktop */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SPJ Fullboard',
    short_name: 'SPJ Fullboard',
    description: 'Cetak otomatis SPJ, SPD, Kwitansi, Nominatif, dan Daftar Hadir dari Excel',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f6fb',
    theme_color: '#14213d',
    lang: 'id',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
