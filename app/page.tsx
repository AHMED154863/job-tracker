import Link from 'next/link';
import { getDb } from '@/lib/db';
import { getStats, listApplications } from '@/lib/queries';
import { STATUSES, STATUS_LABELS, isStatus } from '@/lib/status';
import { formatDate } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';

export const dynamic = 'force-dynamic';

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {hint ? <div className="stat-hint">{hint}</div> : null}
    </div>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const params = await searchParams;
  const filter = isStatus(params.status) ? params.status : 'all';
  const db = getDb();

  const [applications, stats] = await Promise.all([listApplications(db, filter), getStats(db)]);

  return (
    <>
      <section className="page-head">
        <div>
          <h1>Applications</h1>
          <p className="muted">One row per application, newest first. Sample data, reloaded by npm run db:seed.</p>
        </div>
      </section>

      <section className="stats">
        <Stat label="Applications" value={stats.total} />
        <Stat label="Interviewing" value={stats.interviewing} />
        <Stat label="Offers" value={stats.offers} />
        <Stat label="Response rate" value={`${stats.response_rate}%`} hint="interviews + offers / all" />
      </section>

      <div className="filters">
        <Link href="/" className={filter === 'all' ? 'chip chip-active' : 'chip'}>
          All
        </Link>
        {STATUSES.map((status) => (
          <Link
            key={status}
            href={`/?status=${status}`}
            className={filter === status ? 'chip chip-active' : 'chip'}
          >
            {STATUS_LABELS[status]}
          </Link>
        ))}
      </div>

      {applications.length === 0 ? (
        <p className="empty">Nothing with that status yet.</p>
      ) : (
        <div className="card table-card">
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Role</th>
                <th>Status</th>
                <th>Applied</th>
                <th className="num">Notes</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr key={application.id}>
                  <td className="strong" data-label="Company">{application.company}</td>
                  <td data-label="Role">
                    <Link href={`/applications/${application.id}`} className="row-link">
                      {application.role_title}
                    </Link>
                  </td>
                  <td data-label="Status">
                    <StatusBadge status={application.status} />
                  </td>
                  <td className="muted" data-label="Applied">{formatDate(application.applied_on)}</td>
                  <td className="num" data-label="Notes">{application.note_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
