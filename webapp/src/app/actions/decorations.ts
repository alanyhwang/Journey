'use server';

import {
  addDecoration,
  getCurrentUser,
  isJournalError,
  removeDecoration,
  saveDoodle,
  updateDecoration,
  type DecorationPatch,
  type DecorationView,
  type DoodleInput,
  type NewDecoration,
} from '@journey/backend';

export type DecorationResult<T = DecorationView> =
  { ok: true; decoration: T } | { ok: false; error: string };

const GENERIC_ERROR = 'That didn’t stick — please try again.';

async function run<T>(mutation: () => Promise<T>): Promise<DecorationResult<T>> {
  try {
    return { ok: true, decoration: await mutation() };
  } catch (error) {
    if (isJournalError(error)) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: GENERIC_ERROR };
  }
}

export async function addDecorationAction(
  date: string,
  input: NewDecoration,
): Promise<DecorationResult> {
  const user = await getCurrentUser();
  return run(() => addDecoration(user, date, input));
}

export async function updateDecorationAction(
  id: string,
  patch: DecorationPatch,
): Promise<DecorationResult> {
  const user = await getCurrentUser();
  return run(() => updateDecoration(user, id, patch));
}

export async function removeDecorationAction(id: string): Promise<DecorationResult<null>> {
  const user = await getCurrentUser();
  return run(async () => {
    await removeDecoration(user, id);
    return null;
  });
}

export async function saveDoodleAction(
  date: string,
  input: DoodleInput,
): Promise<DecorationResult<DecorationView | null>> {
  const user = await getCurrentUser();
  return run(() => saveDoodle(user, date, input));
}
