import { Pool } from 'pg';

/**
 * The only thing the query layer needs from a database: run SQL with parameters
 * and get rows back. Production uses a Postgres pool; the tests hand in an
 * in-memory Postgres (PGlite) that speaks the same SQL.
 */
export interface Db {
  query<T extends object = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set. Copy .env.example to .env.local and point it at a Postgres database.');
    }
    // Local Postgres has no certificate; hosted ones (Neon, Supabase) require TLS.
    const isLocal = /(^|@)(localhost|127\.0\.0\.1)/.test(connectionString);
    pool = new Pool({
      connectionString,
      max: 5,
      ssl: isLocal ? undefined : { rejectUnauthorized: false },
    });
  }
  return pool;
}

export function getDb(): Db {
  return {
    async query<T extends object>(sql: string, params: unknown[] = []) {
      const result = await getPool().query(sql, params);
      return result.rows as T[];
    },
  };
}
