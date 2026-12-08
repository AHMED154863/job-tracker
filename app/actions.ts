'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getDb } from '@/lib/db';
import { addNote, createApplication, updateStatus } from '@/lib/queries';
import { isStatus } from '@/lib/status';
import { validateApplication, validateNote } from '@/lib/validation';

export type ApplicationFormState = { errors: Record<string, string>; values?: Record<string, string> };
export type NoteFormState = { errors: Record<string, string>; savedAt?: number };

function toRecord(formData: FormData): Record<string, string> {
  const raw: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string') raw[key] = value;
  }
  return raw;
}

/**
 * Every write goes through server-side validation, whatever the browser sent.
 * The form only mirrors the errors; it never decides what is valid.
 */
export async function createApplicationAction(
  _prev: ApplicationFormState,
  formData: FormData,
): Promise<ApplicationFormState> {
  const raw = toRecord(formData);
  const result = validateApplication(raw);
  if (!result.ok) return { errors: result.errors, values: raw };

  const id = await createApplication(getDb(), result.value);
  revalidatePath('/');
  redirect(`/applications/${id}`);
}

export async function addNoteAction(_prev: NoteFormState, formData: FormData): Promise<NoteFormState> {
  const applicationId = Number(formData.get('application_id'));
  if (!Number.isInteger(applicationId) || applicationId <= 0) {
    return { errors: { body: 'Unknown application.' } };
  }

  const result = validateNote(toRecord(formData));
  if (!result.ok) return { errors: result.errors };

  await addNote(getDb(), applicationId, result.value.body);
  revalidatePath(`/applications/${applicationId}`);
  revalidatePath('/');
  return { errors: {}, savedAt: Date.now() };
}

export async function updateStatusAction(formData: FormData): Promise<void> {
  const applicationId = Number(formData.get('application_id'));
  const status = formData.get('status');
  if (!Number.isInteger(applicationId) || applicationId <= 0 || !isStatus(status)) return;

  await updateStatus(getDb(), applicationId, status);
  revalidatePath(`/applications/${applicationId}`);
  revalidatePath('/');
}
