import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import type { Db } from '@/lib/db';

const schema = readFileSync(new URL('../../db/schema.sql', import.meta.url), 'utf8');
const seed = readFileSync(new URL('../../db/seed.sql', import.meta.url), 'utf8');

export type TestDb = { db: Db; client: PGlite; close: () => Promise<void> };

/**
 * Tests run against PGlite: real Postgres, compiled to WebAssembly, in memory.
 * Same SQL as production, no server to start, no data left behind.
 */
export async function createTestDb(): Promise<TestDb> {
  const client = new PGlite();
  await client.exec(schema);

  const db: Db = {
    async query<T extends object>(sql: string, params: unknown[] = []) {
      const result = await client.query<T>(sql, params);
      return result.rows;
    },
  };

  return { db, client, close: () => client.close() };
}

export async function createSeededTestDb(): Promise<TestDb> {
  const testDb = await createTestDb();
  await testDb.client.exec(seed);
  return testDb;
}
