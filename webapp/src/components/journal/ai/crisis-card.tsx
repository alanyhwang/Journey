import type { CrisisResource } from '@journey/backend/shared';

/**
 * Shown instead of any AI step when what was written suggests self-harm, suicidal
 * thoughts or abuse (plan §5.6). The check runs in the app, not in the model, and nothing
 * is sent to the AI. The writer can keep writing by hand, or continue if they're safe.
 */
export function CrisisCard({
  resources,
  onContinue,
}: {
  resources: CrisisResource[];
  onContinue: () => void;
}) {
  return (
    <section
      role="alert"
      aria-label="Support"
      className="px-frame px-frame-sm px-flat m-1 flex flex-col gap-3 bg-[#fff1ec] p-4 [--ink:#c0563f]"
    >
      <p className="font-display text-lg font-bold text-[#8f3a26]">
        You don’t have to carry this alone.
      </p>
      <p className="font-hand text-[22px] leading-[22px]">
        It sounds like you might be going through something really painful. Talking to someone can
        help, right now, any time of day.
      </p>
      <ul className="flex flex-col gap-1.5">
        {resources.map((r) => (
          <li key={r.name} className="text-sm">
            <span className="font-bold">{r.name}</span>
            {' · '}
            {r.url ? (
              <a href={r.url} target="_blank" rel="noreferrer" className="text-meadow underline">
                {r.contact}
              </a>
            ) : (
              r.contact
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-soft">
        Nothing was sent to the AI. You can keep writing below by hand, whenever you’re ready.
      </p>
      <div>
        <button
          type="button"
          data-sound="tick"
          onClick={onContinue}
          className="px-frame px-frame-sm px-btn m-1 px-3 py-1 text-sm font-bold"
        >
          I’m safe right now. Continue with Journey
        </button>
      </div>
    </section>
  );
}
