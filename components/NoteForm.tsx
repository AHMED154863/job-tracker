'use client';

import { useActionState, useEffect, useRef } from 'react';
import { addNoteAction, type NoteFormState } from '@/app/actions';

const initialState: NoteFormState = { errors: {} };

export default function NoteForm({ applicationId }: { applicationId: number }) {
  const [state, formAction, pending] = useActionState(addNoteAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const lastSaved = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (state.savedAt && state.savedAt !== lastSaved.current) {
      lastSaved.current = state.savedAt;
      formRef.current?.reset();
    }
  }, [state.savedAt]);

  return (
    <form ref={formRef} action={formAction} className="note-form">
      <input type="hidden" name="application_id" value={applicationId} />
      <label className="sr-only" htmlFor="body">
        Note
      </label>
      <textarea
        id="body"
        name="body"
        rows={3}
        placeholder="What happened? Call booked, take-home sent, follow-up on Friday..."
      />
      {state.errors.body ? <p className="error">{state.errors.body}</p> : null}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? 'Saving...' : 'Add note'}
        </button>
      </div>
    </form>
  );
}
