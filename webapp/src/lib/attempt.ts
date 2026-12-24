import { isJournalError } from '@journey/backend';

export type Failure = { ok: false; error: string; fieldErrors?: Record<string, string> };
export type Attempt<T> = { ok: true; value: T } | Failure;

export async function attempt<T>(
  operation: () => Promise<T>,
  unexpectedMessage: string,
): Promise<Attempt<T>> {
  try {
    return { ok: true, value: await operation() };
  } catch (error) {
    if (isJournalError(error)) {
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    }
    console.error(error);
    return { ok: false, error: unexpectedMessage };
  }
}
