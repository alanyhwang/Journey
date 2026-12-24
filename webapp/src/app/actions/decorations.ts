'use server';

import {
  addDecoration,
  getCurrentUser,
  removeDecoration,
  saveDoodle,
  updateDecoration,
  type DecorationPatch,
  type DecorationView,
  type DoodleInput,
  type NewDecoration,
} from '@journey/backend';

import { attempt } from '@/lib/attempt';

export type DecorationResult<T = DecorationView> =
  { ok: true; decoration: T } | { ok: false; error: string };

const GENERIC_ERROR = 'That didn’t stick — please try again.';

async function stick<T>(mutation: () => Promise<T>): Promise<DecorationResult<T>> {
  const result = await attempt(mutation, GENERIC_ERROR);
  return result.ok ? { ok: true, decoration: result.value } : result;
}

export async function addDecorationAction(
  date: string,
  input: NewDecoration,
): Promise<DecorationResult> {
  const user = await getCurrentUser();
  return stick(() => addDecoration(user, date, input));
}

export async function updateDecorationAction(
  id: string,
  patch: DecorationPatch,
): Promise<DecorationResult> {
  const user = await getCurrentUser();
  return stick(() => updateDecoration(user, id, patch));
}

export async function removeDecorationAction(id: string): Promise<DecorationResult<null>> {
  const user = await getCurrentUser();
  return stick(async () => {
    await removeDecoration(user, id);
    return null;
  });
}

export async function saveDoodleAction(
  date: string,
  input: DoodleInput,
): Promise<DecorationResult<DecorationView | null>> {
  const user = await getCurrentUser();
  return stick(() => saveDoodle(user, date, input));
}
