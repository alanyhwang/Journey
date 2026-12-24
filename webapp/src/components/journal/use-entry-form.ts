import { startTransition, useActionState } from 'react';

import type { EntryFormState, EntryTarget } from '@/app/actions/journal';
import { useSunshine } from '@/components/delight/sunshine-jar';

type SaveEntry = (
  target: EntryTarget,
  previous: EntryFormState,
  formData: FormData,
) => Promise<EntryFormState>;

export function useEntryForm(save: SaveEntry, target: EntryTarget, onSaved: () => void) {
  const sunshine = useSunshine();
  const [state, formAction, pending] = useActionState(
    async (previous: EntryFormState, formData: FormData) => {
      const result = await save(target, previous, formData);
      if (result.ok) {
        startTransition(() => {
          if (result.lowMood) sunshine?.offer();
          onSaved();
        });
      }
      return result;
    },
    { ok: false },
  );
  return { state, formAction, pending };
}
