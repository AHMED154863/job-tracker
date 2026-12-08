import { readFileSync } from 'node:fs';
import { Client } from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
const isLocal = /(^|@)(localhost|127\.0\.0\.1)/.test(url);

const client = new Client({ connectionString: url, ssl: isLocal ? undefined : { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(schema);
  console.log('Schema applied.');
} finally {
  await client.end();
}
