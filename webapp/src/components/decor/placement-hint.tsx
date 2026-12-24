import { useDecor } from './decor-provider';

export function PlacementHint() {
  const decor = useDecor();
  return (
    <div className="flex flex-col gap-1.5">
      <p className="font-hand text-lg leading-tight text-ink-soft">
        Drag onto a page, or click to stick it on:
      </p>
      <div role="radiogroup" aria-label="Add to" className="flex gap-2">
        {(['left', 'right'] as const).map((side) => (
          <button
            key={side}
            type="button"
            role="radio"
            aria-checked={decor.targetSide === side}
            data-sound="tick"
            onClick={() => decor.setTargetSide(side)}
            className="px-frame px-frame-sm px-btn m-1 flex-1 py-0.5 font-display text-xs font-bold aria-checked:bg-leaf-shadow"
          >
            {side === 'left' ? 'Left page' : 'Right page'}
          </button>
        ))}
      </div>
    </div>
  );
}
