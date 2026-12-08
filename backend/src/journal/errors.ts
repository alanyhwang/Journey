import type { z } from 'zod';

export type JournalErrorCode =
  | 'invalid_date'
  | 'future_date'
  | 'not_found'
  | 'invalid_input'
  /** Decorating a page that has no entries yet (phase 6). */
  | 'blank_page';

/** An expected, user-facing failure. Anything else thrown by the journal service is a bug. */
export class JournalError extends Error {
  constructor(
    readonly code: JournalErrorCode,
    message: string,
    /** Per-field messages for form validation errors. */
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'JournalError';
  }

  static fromZod(error: z.ZodError): JournalError {
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.issues) {
      const key = issue.path.join('.') || 'form';
      fieldErrors[key] ??= issue.message;
    }
    const first = Object.values(fieldErrors)[0] ?? 'Please check the form';
    return new JournalError('invalid_input', first, fieldErrors);
  }
}

export function isJournalError(error: unknown): error is JournalError {
  return error instanceof JournalError;
}
