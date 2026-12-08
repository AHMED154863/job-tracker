import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { listApplications } from '@/lib/queries';
import { isStatus } from '@/lib/status';

export const dynamic = 'force-dynamic';

/** GET /api/applications?status=interviewing - the same query the dashboard uses, as JSON. */
export async function GET(request: Request) {
  const status = new URL(request.url).searchParams.get('status');

  if (status !== null && !isStatus(status)) {
    return NextResponse.json({ error: `Unknown status: ${status}` }, { status: 400 });
  }

  const applications = await listApplications(getDb(), status ?? 'all', 100);
  return NextResponse.json({ count: applications.length, applications });
}
