import { neon } from '@neondatabase/serverless';

type Sql = NonNullable<ReturnType<typeof db>>;

/** Neon bersifat opsional: tanpa DATABASE_URL aplikasi tetap bisa mencetak dokumen. */
export function db() {
  return process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
}

// Tabel cukup dibuat sekali per instance server, bukan di setiap request.
let ready: Promise<void> | null = null;
export function ensureTables(sql: Sql) {
  ready ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS spj_settings (id int PRIMARY KEY, data jsonb NOT NULL)`;
    await sql`CREATE TABLE IF NOT EXISTS spj_datasets (
      id serial PRIMARY KEY, name text NOT NULL, data jsonb NOT NULL,
      created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now())`;
    await sql`CREATE TABLE IF NOT EXISTS spj_batches (
      id serial PRIMARY KEY, filename text, total int, kanwil int, pusat int, created_at timestamptz DEFAULT now())`;
  })().catch((e) => { ready = null; throw e; }); // gagal -> coba lagi di request berikutnya
  return ready;
}
