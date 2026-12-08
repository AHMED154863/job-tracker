import { STATUS_LABELS, type ApplicationStatus } from '@/lib/status';

export default function StatusBadge({ status }: { status: ApplicationStatus }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status]}</span>;
}
