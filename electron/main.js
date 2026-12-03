// Proses utama Electron: menjalankan server Next.js (mode standalone) di latar belakang
// lalu membuka jendela aplikasi yang menampilkan server itu.
const { app, BrowserWindow, dialog, shell, Menu } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

const APP_NAME = 'SPJ Fullboard';
const START_TIMEOUT_MS = 120000; // PC lambat / antivirus bisa membuat start pertama sampai satu menit lebih

let serverProc = null;
let serverLog = '';
let LOG_FILE = '';
let win = null;

/* ------------------------------------------------------------ pembantu */
/** Lokasi server.js hasil `next build`: di dalam resources saat terpasang, di .next/standalone saat dev */
function serverEntry() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'server', 'server.js')
    : path.join(__dirname, '..', '.next', 'standalone', 'server.js');
}

/** Port kosong yang dipilih sistem, supaya tidak bentrok dengan aplikasi lain */
function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
  });
}

/** Baca file .env sederhana (KEY=VALUE) dari folder data pengguna. Opsional: dipakai untuk DATABASE_URL (bila diisi, Neon dipakai menggantikan penyimpanan lokal). */
function userEnv() {
  const file = path.join(app.getPath('userData'), '.env');
  const out = {};
  try {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (m && !line.trim().startsWith('#')) out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  } catch { /* tidak ada file = tanpa database */ }
  return out;
}

/** Tunggu sampai server membuka port. Sengaja tidak meminta halaman: render pertama bisa lambat dan tidak boleh dibatalkan. */
function waitForServer(port, deadline) {
  return new Promise((resolve, reject) => {
    const attempt = () => {
      if (serverProc && serverProc.exitCode !== null) return reject(new Error(`Server berhenti saat dimulai (kode ${serverProc.exitCode}).`));
      const sock = net.connect({ host: '127.0.0.1', port });
      sock.once('connect', () => { sock.destroy(); resolve(); });
      sock.once('error', () => {
        sock.destroy();
        if (Date.now() > deadline) reject(new Error('Server tidak membuka port tepat waktu.'));
        else setTimeout(attempt, 300);
      });
    };
    attempt();
  });
}

async function startServer() {
  const entry = serverEntry();
  if (!fs.existsSync(entry)) throw new Error(`File server tidak ditemukan:\n${entry}\n\nJalankan "npm run desktop:build" dulu.`);
  const port = await freePort();
  serverProc = spawn(process.execPath, [entry], {
    cwd: path.dirname(entry),
    env: { ...process.env, SPJ_DATA_DIR: path.join(app.getPath('userData'), 'data'), ...userEnv(), ELECTRON_RUN_AS_NODE: '1', NODE_ENV: 'production', PORT: String(port), HOSTNAME: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  });
  const logFile = path.join(app.getPath('userData'), 'server.log');
  let out = null;
  try { fs.mkdirSync(app.getPath('userData'), { recursive: true }); out = fs.createWriteStream(logFile, { flags: 'w' }); } catch { /* log opsional */ }
  const keep = (b) => { serverLog = (serverLog + b.toString()).slice(-2000); out?.write(b); };
  serverProc.stdout.on('data', keep); serverProc.stderr.on('data', keep);
  serverProc.on('exit', (code) => out?.end(`\n[server berhenti, kode ${code}]\n`));
  LOG_FILE = logFile;
  await waitForServer(port, Date.now() + START_TIMEOUT_MS);
  return port;
}

function stopServer() {
  if (serverProc && serverProc.exitCode === null) serverProc.kill();
  serverProc = null;
}

/** Muat halaman aplikasi; bila gagal (server masih menghangat), coba lagi beberapa kali */
async function loadApp(w, origin) {
  for (let i = 0; ; i++) {
    try { await w.loadURL(origin); return; }
    catch (e) { if (i >= 7 || w.isDestroyed()) throw e; await new Promise((r) => setTimeout(r, 2000)); }
  }
}

/* ------------------------------------------------------------ jendela */
const LOADING = 'data:text/html;charset=utf-8,' + encodeURIComponent(
  `<body style="margin:0;height:100vh;display:grid;place-items:center;background:#14213d;color:#eaf0ff;font:15px system-ui,sans-serif">
   <div style="text-align:center"><div style="font-size:22px;font-weight:700;letter-spacing:.04em">${APP_NAME}</div>
   <div style="margin-top:8px;opacity:.7">Memulai aplikasi… pembukaan pertama bisa memakan waktu hingga satu menit.</div></div></body>`);

function createWindow() {
  win = new BrowserWindow({
    width: 1366, height: 860, minWidth: 900, minHeight: 600, show: false, title: APP_NAME,
    backgroundColor: '#14213d', autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { win = null; });
  win.loadURL(LOADING);

  // Peringatan "ada perubahan belum disimpan" (beforeunload di halaman) tampil sebagai dialog asli
  win.webContents.on('will-prevent-unload', (e) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'warning', buttons: ['Tutup tanpa menyimpan', 'Kembali'], defaultId: 1, cancelId: 1,
      title: 'Perubahan belum disimpan', message: 'Ada perubahan tabel yang belum disimpan ke Excel.',
      detail: 'Pilih "Kembali" lalu klik "Simpan ke Excel" agar perubahan tidak hilang.',
    });
    if (choice === 0) e.preventDefault(); // preventDefault = abaikan peringatan, jendela tetap ditutup
  });
  return win;
}

/** Tautan keluar (https://…) dibuka di browser bawaan, bukan di dalam aplikasi */
function guardNavigation(w, origin) {
  const external = (url) => { if (/^https?:/i.test(url)) shell.openExternal(url); };
  w.webContents.setWindowOpenHandler(({ url }) => { external(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('data:') || url.startsWith(origin)) return;
    e.preventDefault(); external(url);
  });
}

/* ------------------------------------------------------------ siklus aplikasi */
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    const w = createWindow();
    try {
      const port = await startServer();
      const origin = `http://127.0.0.1:${port}`;
      guardNavigation(w, origin);
      await loadApp(w, origin);
    } catch (err) {
      dialog.showErrorBox(`${APP_NAME} gagal dimulai`, `${err.message}\n\n${serverLog}${LOG_FILE ? `\n\nLog lengkap: ${LOG_FILE}` : ''}`.trim());
      app.quit();
    }
  });

  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', stopServer);
  process.on('exit', stopServer);
}
