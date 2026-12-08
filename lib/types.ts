import type { ApplicationStatus } from './status';

export type ApplicationListRow = {
  id: number;
  company: string;
  role_title: string;
  status: ApplicationStatus;
  applied_on: string;
  job_url: string | null;
  note_count: number;
  last_note_at: string | null;
};

export type ApplicationStats = {
  total: number;
  applied: number;
  interviewing: number;
  offers: number;
  rejected: number;
  response_rate: number;
};

export type ApplicationDetail = {
  id: number;
  company_id: number;
  company: string;
  company_website: string | null;
  company_location: string | null;
  role_title: string;
  status: ApplicationStatus;
  applied_on: string;
  job_url: string | null;
  source: string | null;
  salary_min: number | null;
  salary_max: number | null;
  note_count: number;
};

export type NoteRow = {
  id: number;
  body: string;
  created_at: string;
};
