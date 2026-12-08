import { isStatus, type ApplicationStatus } from './status';

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; errors: Record<string, string> };

export type ApplicationInput = {
  company: string;
  role_title: string;
  job_url: string | null;
  source: string | null;
  status: ApplicationStatus;
  applied_on: string;
  salary_min: number | null;
  salary_max: number | null;
};

export type NoteInput = { body: string };

export const LIMITS = {
  company: 80,
  role_title: 120,
  job_url: 500,
  source: 40,
  note: 2000,
} as const;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_SALARY = 10_000_000;

function read(raw: Record<string, unknown>, key: string): string {
  const value = raw[key];
  return typeof value === 'string' ? value.trim() : '';
}

/** Today as YYYY-MM-DD in the server's timezone, used to reject future dates. */
export function todayISO(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isRealDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function optionalInteger(value: string): number | null | 'invalid' {
  if (value === '') return null;
  if (!/^\d+$/.test(value)) return 'invalid';
  const parsed = Number(value);
  return parsed > MAX_SALARY ? 'invalid' : parsed;
}

function optionalUrl(value: string): string | null | 'invalid' {
  if (value === '') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : 'invalid';
  } catch {
    return 'invalid';
  }
}

export function validateApplication(raw: Record<string, unknown>, now = new Date()): ValidationResult<ApplicationInput> {
  const errors: Record<string, string> = {};

  const company = read(raw, 'company');
  const roleTitle = read(raw, 'role_title');
  const jobUrlRaw = read(raw, 'job_url');
  const source = read(raw, 'source');
  const statusRaw = read(raw, 'status') || 'applied';
  const appliedOn = read(raw, 'applied_on') || todayISO(now);
  const salaryMinRaw = read(raw, 'salary_min');
  const salaryMaxRaw = read(raw, 'salary_max');

  if (company.length < 2 || company.length > LIMITS.company) {
    errors.company = `Company name must be 2 to ${LIMITS.company} characters.`;
  }

  if (roleTitle.length < 2 || roleTitle.length > LIMITS.role_title) {
    errors.role_title = `Role title must be 2 to ${LIMITS.role_title} characters.`;
  }

  const jobUrl = optionalUrl(jobUrlRaw);
  if (jobUrl === 'invalid') {
    errors.job_url = 'Job link must be a full http(s) URL.';
  }

  if (source.length > LIMITS.source) {
    errors.source = `Source must be ${LIMITS.source} characters or fewer.`;
  }

  if (!isStatus(statusRaw)) {
    errors.status = 'Pick a valid status.';
  }

  if (!isRealDate(appliedOn)) {
    errors.applied_on = 'Applied date must look like 2026-03-07.';
  } else if (appliedOn > todayISO(now)) {
    errors.applied_on = 'Applied date cannot be in the future.';
  }

  const salaryMin = optionalInteger(salaryMinRaw);
  const salaryMax = optionalInteger(salaryMaxRaw);
  if (salaryMin === 'invalid') errors.salary_min = 'Minimum salary must be a whole number.';
  if (salaryMax === 'invalid') errors.salary_max = 'Maximum salary must be a whole number.';
  if (typeof salaryMin === 'number' && typeof salaryMax === 'number' && salaryMin > salaryMax) {
    errors.salary_max = 'Maximum salary must be at least the minimum.';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      company,
      role_title: roleTitle,
      job_url: jobUrl === 'invalid' ? null : jobUrl,
      source: source === '' ? null : source,
      status: statusRaw as ApplicationStatus,
      applied_on: appliedOn,
      salary_min: salaryMin === 'invalid' ? null : salaryMin,
      salary_max: salaryMax === 'invalid' ? null : salaryMax,
    },
  };
}

export function validateNote(raw: Record<string, unknown>): ValidationResult<NoteInput> {
  const body = read(raw, 'body');
  if (body.length === 0) return { ok: false, errors: { body: 'Write something first.' } };
  if (body.length > LIMITS.note) return { ok: false, errors: { body: `Keep notes under ${LIMITS.note} characters.` } };
  return { ok: true, value: { body } };
}
