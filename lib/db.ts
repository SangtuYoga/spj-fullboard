import { neon } from '@neondatabase/serverless';

/** Neon bersifat opsional: tanpa DATABASE_URL aplikasi tetap bisa mencetak dokumen. */
export function db() {
  return process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
}

export async function ensureTables(sql: NonNullable<ReturnType<typeof db>>) {
  await sql`CREATE TABLE IF NOT EXISTS spj_settings (id int PRIMARY KEY, data jsonb NOT NULL)`;
  await sql`CREATE TABLE IF NOT EXISTS spj_datasets (
    id serial PRIMARY KEY, name text NOT NULL, data jsonb NOT NULL,
    created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now())`;
  await sql`CREATE TABLE IF NOT EXISTS spj_batches (
    id serial PRIMARY KEY, filename text, total int, kanwil int, pusat int, created_at timestamptz DEFAULT now())`;
}
