// Dijalankan setelah `next build`: melengkapi folder .next/standalone agar bisa berdiri sendiri.
// Mode standalone tidak menyalin aset statis dan folder public, jadi keduanya disalin di sini.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const sa = join(root, '.next', 'standalone');
if (!existsSync(join(sa, 'server.js'))) {
  console.error('Tidak menemukan .next/standalone/server.js. Pastikan next.config.mjs memakai output: "standalone" dan `next build` berhasil.');
  process.exit(1);
}
rmSync(join(sa, '.next', 'static'), { recursive: true, force: true });
cpSync(join(root, '.next', 'static'), join(sa, '.next', 'static'), { recursive: true });
if (existsSync(join(root, 'public'))) cpSync(join(root, 'public'), join(sa, 'public'), { recursive: true });
console.log('Siap: .next/standalone sudah berisi static dan public.');
