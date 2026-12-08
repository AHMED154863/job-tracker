import { afterEach, describe, expect, it } from 'vitest';
import { createSeededTestDb, createTestDb, type TestDb } from './helpers/testDb';
import {
  addNote,
  buildListQuery,
  createApplication,
  getApplication,
  getStats,
  listApplications,
  listNotes,
  updateStatus,
} from '@/lib/queries';

let current: TestDb | null = null;

async function seeded() {
  current = await createSeededTestDb();
  return current;
}

afterEach(async () => {
  await current?.close();
  current = null;
});

describe('listApplications', () => {
  it('joins companies and counts notes for each application', async () => {
    const { db } = await seeded();
    const rows = await listApplications(db);

    expect(rows.length).toBe(12);
    expect(rows.every((row) => row.company.length > 0)).toBe(true);

    const northwind = rows.find((row) => row.role_title === 'Full Stack Developer (React / Node)');
    expect(northwind?.company).toBe('Northwind Logistics');
    expect(northwind?.note_count).toBe(2);
    expect(northwind?.last_note_at).toBeTruthy();

    // An application with no notes still appears, with a zero count.
    const noNotes = rows.find((row) => row.role_title === 'Node.js Developer');
    expect(noNotes?.note_count).toBe(0);
    expect(noNotes?.last_note_at).toBeNull();
  });

  it('returns the newest application first', async () => {
    const { db } = await seeded();
    const rows = await listApplications(db);
    const dates = rows.map((row) => row.applied_on);
    const sorted = [...dates].sort().reverse();
    expect(dates).toEqual(sorted);
  });

  it('filters by status', async () => {
    const { db } = await seeded();
    const rows = await listApplications(db, 'interviewing');

    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.status === 'interviewing')).toBe(true);
  });

  it('returns nothing for a status with no applications', async () => {
    const testDb = await createTestDb();
    current = testDb;
    const rows = await listApplications(testDb.db, 'offer');
    expect(rows).toEqual([]);
  });
});

describe('getStats', () => {
  it('counts statuses and computes the response rate', async () => {
    const { db } = await seeded();
    const stats = await getStats(db);

    expect(stats.total).toBe(12);
    expect(stats.interviewing).toBe(2);
    expect(stats.offers).toBe(1);
    expect(stats.rejected).toBe(3);
    // (2 interviewing + 1 offer) / 12 applications
    expect(stats.response_rate).toBe(25);
  });

  it('reports a zero response rate on an empty table', async () => {
    const testDb = await createTestDb();
    current = testDb;
    const stats = await getStats(testDb.db);
    expect(stats).toMatchObject({ total: 0, response_rate: 0 });
  });
});

describe('createApplication', () => {
  it('reuses an existing company instead of inserting a duplicate', async () => {
    const { db, client } = await seeded();

    const before = await client.query<{ count: number }>('SELECT count(*)::int AS count FROM companies');
    const first = await createApplication(db, {
      company: 'Cedar Labs',
      role_title: 'Senior React Developer',
      job_url: null,
      source: 'Referral',
      status: 'applied',
      applied_on: '2026-01-15',
      salary_min: null,
      salary_max: null,
    });
    const second = await createApplication(db, {
      company: 'cedar labs',
      role_title: 'Frontend Lead',
      job_url: null,
      source: null,
      status: 'saved',
      applied_on: '2026-01-16',
      salary_min: null,
      salary_max: null,
    });
    const after = await client.query<{ count: number }>('SELECT count(*)::int AS count FROM companies');

    expect(after.rows[0].count).toBe(before.rows[0].count);
    expect(first).not.toBe(second);

    const application = await getApplication(db, second);
    expect(application?.company).toBe('Cedar Labs');
  });

  it('keeps the salary check constraint honest', async () => {
    const { client } = await seeded();
    await expect(
      client.query(
        `INSERT INTO applications (company_id, role_title, salary_min, salary_max)
         VALUES (1, 'Broken range', 30000, 20000)`,
      ),
    ).rejects.toThrow();
  });
});

describe('notes and status', () => {
  it('adds a note and reads it back newest first', async () => {
    const { db } = await seeded();
    const application = (await listApplications(db))[0];

    await addNote(db, application.id, 'Second note');
    const notes = await listNotes(db, application.id);

    expect(notes[0].body).toBe('Second note');
    expect(notes.length).toBe(application.note_count + 1);
  });

  it('updates a status and bumps updated_at', async () => {
    const { db, client } = await seeded();
    const application = (await listApplications(db))[0];

    const changed = await updateStatus(db, application.id, 'offer');
    const { rows } = await client.query<{ status: string; updated_at: string; created_at: string }>(
      'SELECT status::text AS status, updated_at::text AS updated_at, created_at::text AS created_at FROM applications WHERE id = $1',
      [application.id],
    );

    expect(changed).toBe(true);
    expect(rows[0].status).toBe('offer');
    expect(new Date(rows[0].updated_at).getTime()).toBeGreaterThanOrEqual(new Date(rows[0].created_at).getTime());

    const missing = await updateStatus(db, 999_999, 'offer');
    expect(missing).toBe(false);
  });
});

describe('the indexes', () => {
  it('are chosen by Postgres for the dashboard queries', async () => {
    const { db, client } = await seeded();

    // Enough rows that the planner would rather use an index than sort the table.
    await client.query(
      `INSERT INTO applications (company_id, role_title, status, applied_on)
       SELECT 1 + (g % 10),
              'Bulk role ' || g,
              (ARRAY['saved', 'applied', 'interviewing', 'offer', 'rejected', 'ghosted']::application_status[])[1 + (g % 6)],
              CURRENT_DATE - (g % 400)
         FROM generate_series(1, 6000) g`,
    );
    await client.query('ANALYZE applications');

    const explain = async (filter: 'all' | 'applied') => {
      const { sql, params } = buildListQuery(filter, 50);
      const plan = await db.query<{ 'QUERY PLAN': string }>(`EXPLAIN ${sql}`, params);
      return plan.map((line) => line['QUERY PLAN']).join('\n');
    };

    // Filtered list: status + applied_on index, and the LIMIT stops the scan early.
    expect(await explain('applied')).toContain('applications_status_applied_on_idx');

    // Unfiltered list: applied_on index, so no sort of the whole table.
    expect(await explain('all')).toContain('applications_applied_on_idx');
  });
});
