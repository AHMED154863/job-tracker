import Link from 'next/link';
import ApplicationForm from '@/components/ApplicationForm';
import { todayISO } from '@/lib/validation';

export const metadata = { title: 'New application - Job Tracker' };

export default function NewApplicationPage() {
  return (
    <>
      <section className="page-head">
        <div>
          <h1>New application</h1>
          <p className="muted">Saving a company that is already in the tracker reuses it, so the dashboard stays one row per application.</p>
        </div>
        <Link href="/" className="btn">
          Back to dashboard
        </Link>
      </section>

      <div className="panel">
        <ApplicationForm today={todayISO()} />
      </div>
    </>
  );
}
