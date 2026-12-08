-- Schema for the job application tracker.
-- Applied by `npm run db:migrate`. Safe to run more than once.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'application_status') THEN
    CREATE TYPE application_status AS ENUM
      ('saved', 'applied', 'interviewing', 'offer', 'rejected', 'ghosted');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS companies (
  id         serial PRIMARY KEY,
  name       text NOT NULL,
  website    text,
  location   text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- One row per company, case-insensitively. Stops "Acme" and "acme" becoming two rows.
CREATE UNIQUE INDEX IF NOT EXISTS companies_name_lower_idx ON companies (lower(name));

CREATE TABLE IF NOT EXISTS applications (
  id         serial PRIMARY KEY,
  company_id integer NOT NULL REFERENCES companies (id) ON DELETE CASCADE,
  role_title text NOT NULL,
  job_url    text,
  source     text,
  status     application_status NOT NULL DEFAULT 'applied',
  applied_on date NOT NULL DEFAULT CURRENT_DATE,
  salary_min integer,
  salary_max integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT salary_range_check
    CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max)
);

CREATE TABLE IF NOT EXISTS notes (
  id             serial PRIMARY KEY,
  application_id integer NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
  body           text NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- The index that earns its keep: the dashboard asks for one status, newest
-- first. It carries the id too, so it matches the ORDER BY exactly and the
-- LIMIT can stop after the first page instead of sorting the table.
CREATE INDEX IF NOT EXISTS applications_status_applied_on_idx
  ON applications (status, applied_on DESC, id DESC);

-- The unfiltered dashboard lists everything newest first, so it gets its own
-- index; the status index above cannot serve that ordering.
CREATE INDEX IF NOT EXISTS applications_applied_on_idx
  ON applications (applied_on DESC, id DESC);

-- Notes are only ever read for a single application, newest first.
CREATE INDEX IF NOT EXISTS notes_application_created_idx
  ON notes (application_id, created_at DESC);
