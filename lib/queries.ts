import type { Db } from './db';
import type { ApplicationStatus } from './status';
import type { ApplicationDetail, ApplicationListRow, ApplicationStats, NoteRow } from './types';

export type ApplicationFilter = ApplicationStatus | 'all';

/**
 * The dashboard query. This is the interesting SQL in the project:
 *
 *   applications -> companies      inner join, every application has one company
 *   applications -> notes          left join lateral, an aggregate per application
 *
 * The notes side is a lateral join rather than a plain GROUP BY so Postgres only
 * counts notes for the rows the LIMIT actually returns, instead of aggregating
 * the whole notes table on every page load.
 */
const LIST_SELECT = `
  SELECT a.id,
         c.name AS company,
         a.role_title,
         a.status::text AS status,
         to_char(a.applied_on, 'YYYY-MM-DD') AS applied_on,
         a.job_url,
         COALESCE(n.note_count, 0) AS note_count,
         to_char(n.last_note_at, 'YYYY-MM-DD HH24:MI') AS last_note_at
    FROM applications a
    JOIN companies c ON c.id = a.company_id
    LEFT JOIN LATERAL (
      SELECT count(*)::int AS note_count,
             max(created_at) AS last_note_at
        FROM notes
       WHERE notes.application_id = a.id
    ) n ON true`;

const LIST_ORDER = `
   ORDER BY a.applied_on DESC, a.id DESC`;

export function buildListQuery(filter: ApplicationFilter = 'all', limit = 50): { sql: string; params: unknown[] } {
  if (filter === 'all') {
    return { sql: `${LIST_SELECT}${LIST_ORDER}\n   LIMIT $1`, params: [limit] };
  }
  return {
    sql: `${LIST_SELECT}\n   WHERE a.status = $1::application_status${LIST_ORDER}\n   LIMIT $2`,
    params: [filter, limit],
  };
}

export async function listApplications(db: Db, filter: ApplicationFilter = 'all', limit = 50): Promise<ApplicationListRow[]> {
  const { sql, params } = buildListQuery(filter, limit);
  return db.query<ApplicationListRow>(sql, params);
}

export async function getStats(db: Db): Promise<ApplicationStats> {
  const [row] = await db.query<Omit<ApplicationStats, 'response_rate'>>(`
    SELECT count(*)::int AS total,
           count(*) FILTER (WHERE status = 'applied')::int AS applied,
           count(*) FILTER (WHERE status = 'interviewing')::int AS interviewing,
           count(*) FILTER (WHERE status = 'offer')::int AS offers,
           count(*) FILTER (WHERE status IN ('rejected', 'ghosted'))::int AS rejected
      FROM applications`);

  const total = row?.total ?? 0;
  const answered = (row?.interviewing ?? 0) + (row?.offers ?? 0);

  return {
    total,
    applied: row?.applied ?? 0,
    interviewing: row?.interviewing ?? 0,
    offers: row?.offers ?? 0,
    rejected: row?.rejected ?? 0,
    response_rate: total === 0 ? 0 : Math.round((answered / total) * 100),
  };
}

export async function getApplication(db: Db, id: number): Promise<ApplicationDetail | null> {
  const [row] = await db.query<ApplicationDetail>(
    `
    SELECT a.id,
           c.id AS company_id,
           c.name AS company,
           c.website AS company_website,
           c.location AS company_location,
           a.role_title,
           a.status::text AS status,
           to_char(a.applied_on, 'YYYY-MM-DD') AS applied_on,
           a.job_url,
           a.source,
           a.salary_min,
           a.salary_max,
           (SELECT count(*)::int FROM notes n WHERE n.application_id = a.id) AS note_count
      FROM applications a
      JOIN companies c ON c.id = a.company_id
     WHERE a.id = $1`,
    [id],
  );
  return row ?? null;
}

export async function listNotes(db: Db, applicationId: number): Promise<NoteRow[]> {
  return db.query<NoteRow>(
    `
    SELECT id, body, to_char(created_at, 'YYYY-MM-DD HH24:MI') AS created_at
      FROM notes
     WHERE application_id = $1
     ORDER BY created_at DESC, id DESC`,
    [applicationId],
  );
}

export type NewApplication = {
  company: string;
  role_title: string;
  job_url: string | null;
  source: string | null;
  status: ApplicationStatus;
  applied_on: string;
  salary_min: number | null;
  salary_max: number | null;
};

/**
 * Creates the application, and the company only if it is new.
 * The unique index on lower(name) is what makes the upsert possible:
 * a second application to the same company reuses the existing row.
 */
export async function createApplication(db: Db, input: NewApplication): Promise<number> {
  const [row] = await db.query<{ id: number }>(
    `
    WITH company AS (
      INSERT INTO companies (name)
      VALUES ($1)
      ON CONFLICT ((lower(name))) DO UPDATE SET name = companies.name
      RETURNING id
    )
    INSERT INTO applications (company_id, role_title, job_url, source, status, applied_on, salary_min, salary_max)
    SELECT company.id, $2, $3, $4, $5::application_status, $6::date, $7, $8
      FROM company
    RETURNING id`,
    [
      input.company,
      input.role_title,
      input.job_url,
      input.source,
      input.status,
      input.applied_on,
      input.salary_min,
      input.salary_max,
    ],
  );
  return row.id;
}

export async function addNote(db: Db, applicationId: number, body: string): Promise<number> {
  const [row] = await db.query<{ id: number }>(
    `INSERT INTO notes (application_id, body) VALUES ($1, $2) RETURNING id`,
    [applicationId, body],
  );
  return row.id;
}

export async function updateStatus(db: Db, id: number, status: ApplicationStatus): Promise<boolean> {
  const rows = await db.query<{ id: number }>(
    `UPDATE applications SET status = $2::application_status, updated_at = now() WHERE id = $1 RETURNING id`,
    [id, status],
  );
  return rows.length > 0;
}
