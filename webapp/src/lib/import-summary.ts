import type { ImportSummary } from '@journey/backend/shared';

import { countNoun } from './count-noun';

export function describeImport(summary: ImportSummary): string {
  const entries = countNoun(summary.entriesAdded, 'entry', 'entries');
  const days = countNoun(summary.days, 'day', 'days');
  const decorations = summary.decorations > 0 ? ` and ${summary.decorations} decorations` : '';
  const skipped =
    summary.entriesSkipped > 0
      ? ` ${summary.entriesSkipped} you already had were left as they are.`
      : '';
  const future =
    summary.futureSkipped > 0 ? ` ${summary.futureSkipped} dated after today were skipped.` : '';
  return `Imported ${entries} on ${days}${decorations}.${skipped}${future}`;
}
