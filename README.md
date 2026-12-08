# Job Tracker

A small job-application tracker: log every application, see where each one stands, keep notes per application.
Built as a full-stack exercise: Next.js App Router, React, TypeScript and Postgres, with plain SQL instead of an ORM.

- Live: https://job-tracker-ahmed-zakaria2.vercel.app
- Stack: Next.js 16 (App Router), React 19, TypeScript, Postgres 16, `pg`, Vitest

![Dashboard](docs/screenshot.png)

## What it does

- **Dashboard** (`/`): every application with company, role, status, applied date and note count. Filter by status; the counters at the top show totals, interviews, offers and response rate.
- **Add an application** (`/applications/new`): a validated form. A company that is already in the tracker is reused instead of duplicated, so "Cedar Labs" never appears twice.
- **Application page** (`/applications/[id]`): details, notes newest first, add a note, change the status.
- **JSON API** (`/api/applications?status=interviewing`): the same list query, returned as JSON.

All data is sample data. No real person, company or application is represented.

## Run it locally

```bash
npm install
cp .env.example .env.local     # point DATABASE_URL at any Postgres
npm run db:migrate             # create tables, enum and indexes
npm run db:seed                # load the sample data
npm run dev                    # http://localhost:3000
```

No Postgres yet? Either

```bash
docker run --rm -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16
```

or a free hosted database (Neon, Supabase) and paste its connection string into `.env.local`.

Other scripts:

```bash
npm test          # 23 tests, no database needed
npm run typecheck
npm run build
```

## Schema

```
companies                     applications                        notes
----------------------------  ----------------------------------  ------------------------------
id                            id                                  id
name        (unique,         company_id  -> companies(id)        application_id -> applications(id)
             case-insensitive) role_title                         body
website                       job_url, source                     created_at
location                      status      (enum)                  index: (application_id, created_at DESC)
created_at                    applied_on  (date)
                              salary_min, salary_max
                                check: min <= max when both are set
                              created_at, updated_at
```

Statuses: `saved`, `applied`, `interviewing`, `offer`, `rejected`, `ghosted`.

Three tables, two foreign keys, one enum, one check constraint, four indexes.

## The SQL worth looking at

**1. The join** (`lib/queries.ts`, `buildListQuery`). The dashboard reads applications, joins companies for the name, and needs a note count per row:

```sql
SELECT a.id, c.name AS company, a.role_title, a.status::text AS status,
       to_char(a.applied_on, 'YYYY-MM-DD') AS applied_on,
       COALESCE(n.note_count, 0) AS note_count,
       to_char(n.last_note_at, 'YYYY-MM-DD HH24:MI') AS last_note_at
  FROM applications a
  JOIN companies c ON c.id = a.company_id
  LEFT JOIN LATERAL (
    SELECT count(*)::int AS note_count, max(created_at) AS last_note_at
      FROM notes
     WHERE notes.application_id = a.id
  ) n ON true
 WHERE a.status = $1::application_status     -- only when filtering
 ORDER BY a.applied_on DESC, a.id DESC
 LIMIT $2
```

The notes side is a lateral join rather than a plain `GROUP BY`: it counts notes for the rows the `LIMIT` actually returns instead of aggregating the whole notes table on every page load. `LEFT` because an application with no notes must still appear.

**2. The index that matters**: `applications (status, applied_on DESC, id DESC)`.

It matches the filtered query exactly: equality on `status`, then the `ORDER BY` columns in the same direction. Postgres can walk the index and stop after 50 rows instead of reading the table and sorting it. `applications (applied_on DESC, id DESC)` does the same for the unfiltered view. `tests/queries.test.ts` inserts 6000 rows, runs `EXPLAIN` on both queries and asserts the planner picks each index.

**3. Company upsert** (`createApplication`):

```sql
WITH company AS (
  INSERT INTO companies (name) VALUES ($1)
  ON CONFLICT ((lower(name))) DO UPDATE SET name = companies.name
  RETURNING id
)
INSERT INTO applications (company_id, role_title, ...)
SELECT company.id, $2, ... FROM company
RETURNING id;
```

The unique index on `lower(name)` makes the conflict target work, so "Cedar Labs" and "cedar labs" are the same company. The no-op `DO UPDATE` is there because `DO NOTHING` would not return the existing row.

## Tests

`npm test` runs 23 tests in two files, against a fresh in-memory Postgres for every test (PGlite: real Postgres compiled to WebAssembly), so there is no database to start and nothing left behind.

- `tests/queries.test.ts` (11): the list query joins companies and counts notes correctly, applications without notes still appear with a count of 0, ordering is newest first, the status filter works, stats and the response rate are right, the company upsert does not duplicate a company, the salary check constraint rejects a backwards range, notes are read newest first, a status update bumps `updated_at`, and `EXPLAIN` uses both indexes.
- `tests/validation.test.ts` (12): required fields, non-`http(s)` job links, impossible and future dates, backwards salary ranges, unknown statuses, note length, defaults.

## Decisions

- **Plain SQL, no ORM.** The point of the project is the SQL, and there are only six queries. They are readable as written.
- **Server actions for writes.** No hand-written `fetch` + JSON layer, and the forms work without client JavaScript. One route handler exists so the same query is also available as JSON.
- **Validation on the server** (`lib/validation.ts`). The form mirrors the error messages; it never decides what is valid.
- **Dates as `date`, money as integer.** No timezone surprises on `applied_on`; salaries are whole EGP per month, no floating point.
- **PGlite for tests.** Real Postgres semantics with zero setup, which is why `npm test` works on a clean machine.

## Deploy

Deployed on Vercel with a Neon Postgres database. `DATABASE_URL` is set in the project's environment variables; the schema and sample data were loaded once with `npm run db:migrate` and `npm run db:seed`. Pushes to `main` deploy automatically.
