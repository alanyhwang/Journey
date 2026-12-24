import type { EntryView } from '@journey/backend/shared';

import { FlowerRow } from '@/components/ui/felt-flower';
import { PencilIcon } from '@/components/ui/icons';

import { DeleteControl } from './delete-control';
import { TagChips } from './tags';

export function GratitudeCard({ entry, onEdit }: { entry: EntryView; onEdit: () => void }) {
  return (
    <article className="group px-frame px-frame-sm relative m-1 bg-paper px-4 pt-2 pb-1.5">
      <p className="px-ruled font-hand text-2xl leading-[28px] whitespace-pre-wrap">{entry.body}</p>
      <div className="mt-1 flex min-h-9 items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <FlowerRow value={entry.moodRating} />
          <TagChips tags={entry.tags} />
        </div>
        <div className="ml-auto flex items-center gap-1 opacity-70 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          <button
            data-sound="tick"
            type="button"
            aria-label="Edit gratitude"
            onClick={onEdit}
            className="cursor-pointer p-1.5 text-ink-soft hover:bg-[#f3e6cf] hover:text-ink"
          >
            <PencilIcon />
          </button>
          <DeleteControl entryId={entry.id} what="Gratitude" />
        </div>
      </div>
    </article>
  );
}
