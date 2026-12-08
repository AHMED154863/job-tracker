'use client';

import { useActionState } from 'react';
import { createApplicationAction, type ApplicationFormState } from '@/app/actions';
import { STATUSES, STATUS_LABELS } from '@/lib/status';

const initialState: ApplicationFormState = { errors: {} };

export default function ApplicationForm({ today }: { today: string }) {
  const [state, formAction, pending] = useActionState(createApplicationAction, initialState);
  const value = (key: string, fallback = '') => state.values?.[key] ?? fallback;

  return (
    <form action={formAction} className="stack" noValidate>
      <div className="row-2">
        <div className="field">
          <label htmlFor="company">Company</label>
          <input id="company" name="company" type="text" defaultValue={value('company')} placeholder="Cedar Labs" />
          {state.errors.company ? <p className="error">{state.errors.company}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="role_title">Role</label>
          <input id="role_title" name="role_title" type="text" defaultValue={value('role_title')} placeholder="Frontend Engineer" />
          {state.errors.role_title ? <p className="error">{state.errors.role_title}</p> : null}
        </div>
      </div>

      <div className="field">
        <label htmlFor="job_url">Job link</label>
        <input id="job_url" name="job_url" type="url" defaultValue={value('job_url')} placeholder="https://company.example.com/careers/role" />
        {state.errors.job_url ? <p className="error">{state.errors.job_url}</p> : null}
      </div>

      <div className="row-2">
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={value('status', 'applied')}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
          {state.errors.status ? <p className="error">{state.errors.status}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="applied_on">Applied on</label>
          <input id="applied_on" name="applied_on" type="date" defaultValue={value('applied_on', today)} />
          {state.errors.applied_on ? <p className="error">{state.errors.applied_on}</p> : null}
        </div>
      </div>

      <div className="row-2">
        <div className="field">
          <label htmlFor="salary_min">Salary from (EGP / month)</label>
          <input id="salary_min" name="salary_min" type="number" min="0" defaultValue={value('salary_min')} placeholder="18000" />
          {state.errors.salary_min ? <p className="error">{state.errors.salary_min}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="salary_max">Salary to (EGP / month)</label>
          <input id="salary_max" name="salary_max" type="number" min="0" defaultValue={value('salary_max')} placeholder="24000" />
          {state.errors.salary_max ? <p className="error">{state.errors.salary_max}</p> : null}
        </div>
      </div>

      <div className="field">
        <label htmlFor="source">Where you found it</label>
        <input id="source" name="source" type="text" defaultValue={value('source')} placeholder="LinkedIn, referral, company site..." />
        {state.errors.source ? <p className="error">{state.errors.source}</p> : null}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? 'Saving...' : 'Save application'}
        </button>
      </div>
    </form>
  );
}
