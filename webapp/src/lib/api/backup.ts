import type { ImportSummary } from '@journey/backend/shared';

export type ImportResult = { ok: true; summary: ImportSummary } | { ok: false; error: string };

export async function importBackup(file: File): Promise<ImportResult> {
  try {
    const response = await fetch('/api/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: await file.text(),
    });
    return (await response.json()) as ImportResult;
  } catch {
    return { ok: false, error: 'Couldn’t read or send that file.' };
  }
}
