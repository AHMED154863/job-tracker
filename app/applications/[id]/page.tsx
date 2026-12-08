import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/lib/db';
import { getApplication, listNotes } from '@/lib/queries';
import { STATUSES, STATUS_LABELS } from '@/lib/status';
import { formatDate, formatSalary } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import NoteForm from '@/components/NoteForm';
import { updateStatusAction } from '@/app/actions';

export const dynamic = 'force-dynamic';

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const applicationId = Number(id);
  if (!Number.isInteger(applicationId) || applicationId <= 0) notFound();

  const db = getDb();
  const application = await getApplication(db, applicationId);
  if (!application) notFound();

  const notes = await listNotes(db, applicationId);

  return (
    <>
      <section className="page-head">
        <div>
          <p className="muted">
            <Link href="/">Applications</Link> / {application.company}
          </p>
          <h1>{application.role_title}</h1>
          <p>
            <StatusBadge status={application.status} />
          </p>
        </div>
        <Link href="/" className="btn">
          Back to dashboard
        </Link>
      </section>

      <div className="detail-grid">
        <div className="panel">
          <h2>Notes</h2>
          <NoteForm applicationId={application.id} />

          {notes.length === 0 ? (
            <p className="muted">No notes yet.</p>
          ) : (
            <ul className="notes">
              {notes.map((note) => (
                <li key={note.id} className="note">
                  <div className="note-time">{note.created_at}</div>
                  <p>{note.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="panel">
          <h2>Details</h2>
          <dl className="meta">
            <dt>Company</dt>
            <dd>
              {application.company_website ? (
                <a href={application.company_website} target="_blank" rel="noreferrer">
                  {application.company}
                </a>
              ) : (
                application.company
              )}
            </dd>
            <dt>Location</dt>
            <dd>{application.company_location ?? 'Not stated'}</dd>
            <dt>Applied on</dt>
            <dd>{formatDate(application.applied_on)}</dd>
            <dt>Found on</dt>
            <dd>{application.source ?? 'Not stated'}</dd>
            <dt>Salary</dt>
            <dd>{formatSalary(application.salary_min, application.salary_max)}</dd>
            <dt>Job link</dt>
            <dd>
              {application.job_url ? (
                <a href={application.job_url} target="_blank" rel="noreferrer">
                  Open posting
                </a>
              ) : (
                'Not added'
              )}
            </dd>
          </dl>

          <form action={updateStatusAction} className="status-form">
            <input type="hidden" name="application_id" value={application.id} />
            <label className="sr-only" htmlFor="status">
              Status
            </label>
            <select id="status" name="status" defaultValue={application.status}>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            <button type="submit" className="btn">
              Update status
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
