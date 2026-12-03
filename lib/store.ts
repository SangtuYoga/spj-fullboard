import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Settings } from './calc';
import { db, ensureTables } from './db';

/**
 * Penyimpanan pengaturan, data peserta tersimpan, dan riwayat cetak.
 * Pilihan, berurutan:
 *  1. DATABASE_URL terisi        -> Neon (Postgres)         [web / Vercel]
 *  2. SPJ_DATA_DIR terisi        -> file JSON di komputer   [aplikasi desktop .exe]
 *  3. keduanya kosong            -> tanpa penyimpanan (null)
 */
export type StorageKind = 'neon' | 'local';

export interface DatasetRow { id: number; name: string; jumlah: number; updated_at: string }
export interface HistoryRow { id: number; filename: string; total: number; kanwil: number; pusat: number; created_at: string }
export interface Batch { filename: string; total: number; kanwil: number; pusat: number }

export interface Store {
  kind: StorageKind;
  getSettings(): Promise<Partial<Settings> | null>;
  putSettings(data: Settings): Promise<void>;
  listDatasets(): Promise<DatasetRow[]>;
  getDataset(id: number): Promise<{ id: number; name: string; data: unknown[] } | null>;
  createDataset(name: string, rows: unknown[]): Promise<number>;
  updateDataset(id: number, name: string, rows: unknown[]): Promise<void>;
  deleteDataset(id: number): Promise<void>;
  listHistory(): Promise<HistoryRow[]>;
  addHistory(b: Batch): Promise<void>;
}

/** Penyimpanan aktif, atau null bila tidak ada yang dikonfigurasi. */
export function store(): Store | null {
  const sql = db();
  if (sql) return neonStore(sql);
  if (process.env.SPJ_DATA_DIR) return fileStore(process.env.SPJ_DATA_DIR);
  return null;
}

/* ------------------------------------------------------------ Neon */
function neonStore(sql: NonNullable<ReturnType<typeof db>>): Store {
  const ready = () => ensureTables(sql);
  return {
    kind: 'neon',
    async getSettings() {
      await ready();
      const rows = await sql`SELECT data FROM spj_settings WHERE id = 1`;
      return (rows[0]?.data as Partial<Settings>) ?? null;
    },
    async putSettings(data) {
      await ready();
      await sql`INSERT INTO spj_settings (id, data) VALUES (1, ${JSON.stringify(data)}::jsonb)
                ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`;
    },
    async listDatasets() {
      await ready();
      return (await sql`SELECT id, name, jsonb_array_length(data) AS jumlah, updated_at FROM spj_datasets ORDER BY updated_at DESC LIMIT 50`) as DatasetRow[];
    },
    async getDataset(id) {
      await ready();
      const r = await sql`SELECT id, name, data FROM spj_datasets WHERE id = ${id}`;
      return (r[0] as { id: number; name: string; data: unknown[] }) ?? null;
    },
    async createDataset(name, rows) {
      await ready();
      const r = await sql`INSERT INTO spj_datasets (name, data) VALUES (${name}, ${JSON.stringify(rows)}::jsonb) RETURNING id`;
      return r[0].id as number;
    },
    async updateDataset(id, name, rows) {
      await ready();
      await sql`UPDATE spj_datasets SET name = ${name}, data = ${JSON.stringify(rows)}::jsonb, updated_at = now() WHERE id = ${id}`;
    },
    async deleteDataset(id) {
      await ready();
      await sql`DELETE FROM spj_datasets WHERE id = ${id}`;
    },
    async listHistory() {
      await ready();
      return (await sql`SELECT id, filename, total, kanwil, pusat, created_at FROM spj_batches ORDER BY id DESC LIMIT 10`) as HistoryRow[];
    },
    async addHistory(b) {
      await ready();
      await sql`INSERT INTO spj_batches (filename, total, kanwil, pusat) VALUES (${b.filename}, ${b.total}, ${b.kanwil}, ${b.pusat})`;
    },
  };
}

/* ------------------------------------------------------------ File lokal */
interface DatasetRec { id: number; name: string; data: unknown[]; created_at: string; updated_at: string }
interface HistoryRec extends HistoryRow {}
interface FileData { settings: Partial<Settings> | null; datasets: DatasetRec[]; history: HistoryRec[]; seq: { dataset: number; history: number } }
const EMPTY = (): FileData => ({ settings: null, datasets: [], history: [], seq: { dataset: 0, history: 0 } });

// Semua penulisan dalam satu antrean agar dua permintaan bersamaan tidak saling menimpa.
let queue: Promise<unknown> = Promise.resolve();
const serial = <T>(job: () => Promise<T>): Promise<T> => {
  const run = queue.then(job, job);
  queue = run.catch(() => {});
  return run;
};

function fileStore(dir: string): Store {
  const file = path.join(dir, 'spj-data.json');

  async function read(): Promise<FileData> {
    try {
      const d = JSON.parse(await readFile(file, 'utf8')) as Partial<FileData>;
      return { ...EMPTY(), ...d, seq: { ...EMPTY().seq, ...(d.seq ?? {}) } };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return EMPTY();
      throw e; // file ada tetapi rusak: jangan ditimpa diam-diam
    }
  }
  // Tulis ke file sementara lalu ganti, supaya file utama tidak setengah tertulis bila aplikasi tertutup mendadak
  async function write(d: FileData) {
    await mkdir(dir, { recursive: true });
    const tmp = file + '.tmp';
    await writeFile(tmp, JSON.stringify(d), 'utf8');
    await rename(tmp, file);
  }
  const change = <T>(fn: (d: FileData) => T): Promise<T> => serial(async () => { const d = await read(); const out = fn(d); await write(d); return out; });

  return {
    kind: 'local',
    async getSettings() { return (await read()).settings; },
    putSettings: (data) => change((d) => { d.settings = data; }),
    async listDatasets() {
      return (await read()).datasets
        .map((r) => ({ id: r.id, name: r.name, jumlah: r.data.length, updated_at: r.updated_at }))
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 50);
    },
    async getDataset(id) {
      const r = (await read()).datasets.find((x) => x.id === id);
      return r ? { id: r.id, name: r.name, data: r.data } : null;
    },
    createDataset: (name, rows) => change((d) => {
      const id = ++d.seq.dataset, now = new Date().toISOString();
      d.datasets.push({ id, name, data: rows, created_at: now, updated_at: now });
      return id;
    }),
    updateDataset: (id, name, rows) => change((d) => {
      const r = d.datasets.find((x) => x.id === id);
      if (r) { r.name = name; r.data = rows; r.updated_at = new Date().toISOString(); }
    }),
    deleteDataset: (id) => change((d) => { d.datasets = d.datasets.filter((x) => x.id !== id); }),
    async listHistory() { return (await read()).history.slice(-10).reverse(); },
    addHistory: (b) => change((d) => {
      d.history.push({ id: ++d.seq.history, ...b, created_at: new Date().toISOString() });
      d.history = d.history.slice(-200); // riwayat lama dipangkas
    }),
  };
}
