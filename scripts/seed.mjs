import { readFileSync } from 'node:fs';
import { Client } from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

const seed = readFileSync(new URL('../db/seed.sql', import.meta.url), 'utf8');
const isLocal = /(^|@)(localhost|127\.0\.0\.1)/.test(url);

const client = new Client({ connectionString: url, ssl: isLocal ? undefined : { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(seed);
  const { rows } = await client.query('SELECT count(*)::int AS applications FROM applications');
  console.log(`Sample data loaded: ${rows[0].applications} applications.`);
} finally {
  await client.end();
}
