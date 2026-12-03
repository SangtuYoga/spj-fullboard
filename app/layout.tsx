import './globals.css';
import type { ReactNode } from 'react';

export const metadata = { title: 'SPJ Fullboard', description: 'Cetak otomatis SPJ/SPD/Kwitansi/Riil dari Excel basis rekon' };
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#14213d' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (<html lang="id"><body>{children}</body></html>);
}
