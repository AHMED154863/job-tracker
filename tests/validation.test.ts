import { describe, expect, it } from 'vitest';
import { todayISO, validateApplication, validateNote } from '@/lib/validation';

const today = new Date('2026-03-07T09:00:00');

const valid = {
  company: 'Cedar Labs',
  role_title: 'Frontend Engineer',
  job_url: 'https://cedarlabs.example.com/jobs/react',
  source: 'LinkedIn',
  status: 'applied',
  applied_on: '2026-03-01',
  salary_min: '18000',
  salary_max: '24000',
};

describe('validateApplication', () => {
  it('accepts a complete application', () => {
    const result = validateApplication(valid, today);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.company).toBe('Cedar Labs');
      expect(result.value.salary_min).toBe(18000);
      expect(result.value.salary_max).toBe(24000);
    }
  });

  it('defaults the date and status when they are left out', () => {
    const result = validateApplication({ company: 'Orbit', role_title: 'Backend Dev' }, today);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.status).toBe('applied');
      expect(result.value.applied_on).toBe('2026-03-07');
      expect(result.value.job_url).toBeNull();
      expect(result.value.salary_min).toBeNull();
    }
  });

  it('rejects missing and too short fields', () => {
    const result = validateApplication({ company: ' ', role_title: 'X' }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.company).toBeDefined();
      expect(result.errors.role_title).toBeDefined();
    }
  });

  it('rejects a job link that is not http(s)', () => {
    const result = validateApplication({ ...valid, job_url: 'javascript:alert(1)' }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.job_url).toBeDefined();
  });

  it('rejects a future applied date', () => {
    const result = validateApplication({ ...valid, applied_on: '2026-03-08' }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.applied_on).toBeDefined();
  });

  it('rejects an impossible date', () => {
    const result = validateApplication({ ...valid, applied_on: '2026-02-31' }, today);
    expect(result.ok).toBe(false);
  });

  it('rejects a salary range that runs backwards', () => {
    const result = validateApplication({ ...valid, salary_min: '30000', salary_max: '20000' }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.salary_max).toBeDefined();
  });

  it('rejects an unknown status', () => {
    const result = validateApplication({ ...valid, status: 'hired' }, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.status).toBeDefined();
  });
});

describe('validateNote', () => {
  it('accepts a short note', () => {
    expect(validateNote({ body: 'Call booked for Thursday' }).ok).toBe(true);
  });

  it('rejects an empty note', () => {
    const result = validateNote({ body: '   ' });
    expect(result.ok).toBe(false);
  });

  it('rejects an oversized note', () => {
    const result = validateNote({ body: 'x'.repeat(2001) });
    expect(result.ok).toBe(false);
  });
});

describe('todayISO', () => {
  it('formats a local date as YYYY-MM-DD', () => {
    expect(todayISO(today)).toBe('2026-03-07');
  });
});
