import type { RewardsView } from '@journey/backend/shared';

import { StickerImage } from '@/components/decor/decor-art';
import { STICKER_ART } from '@/data/stickers';

type NewFriends = RewardsView['fresh'];

const FRIENDS_SHOWN = 3;

function listNames(friends: NewFriends): string {
  const names = friends.map((f) => STICKER_ART[f.slug].label);
  const listed = names.slice(0, FRIENDS_SHOWN).join(' · ');
  const unlisted = names.length - FRIENDS_SHOWN;
  return unlisted > 0 ? `${listed} and ${unlisted} more` : listed;
}

export function Celebration({
  friends,
  onDismiss,
}: {
  friends: NewFriends;
  onDismiss: () => void;
}) {
  const [first, ...others] = friends;
  if (!first) return null;
  const headline =
    others.length > 0
      ? `${friends.length} new friends wandered into your journal!`
      : 'A new friend wandered into your journal!';
  const whereToFind =
    others.length > 0
      ? 'They’re waiting in the sticker drawer (Decorate).'
      : `${first.note} It’s in the sticker drawer.`;

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="new-friend-title"
      className="reward-pop px-frame pointer-events-auto fixed top-3 left-[calc(340px+(100vw-364px)/2)] z-50 m-1 flex max-h-24 w-[min(600px,calc(100vw-380px))] -translate-x-1/2 items-center gap-3 bg-paper px-3 py-2"
    >
      <ul className="flex shrink-0 items-center gap-1" aria-hidden="true">
        {friends.slice(0, FRIENDS_SHOWN).map((f) => (
          <li key={f.slug} className="w-11 animate-[sticker-wiggle_900ms_steps(6)_2]">
            <StickerImage slug={f.slug} />
          </li>
        ))}
      </ul>
      <div className="min-w-0 flex-1">
        <h2
          id="new-friend-title"
          className="font-display text-base leading-tight font-bold text-meadow"
        >
          {headline}
        </h2>
        <p className="font-display text-sm leading-tight text-ink">{listNames(friends)}</p>
        <p className="truncate font-hand text-lg leading-tight text-ink-soft">{whereToFind}</p>
      </div>
      <button
        type="button"
        data-sound="wood"
        onClick={onDismiss}
        className="px-frame px-frame-sm px-wood m-1 shrink-0 px-3 py-1 font-display text-sm font-bold"
      >
        Lovely!
      </button>
    </section>
  );
}
