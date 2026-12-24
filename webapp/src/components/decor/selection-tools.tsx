import { TrashIcon, TurnLeftIcon, TurnRightIcon } from '@/components/ui/icons';
import { STICKER_ART } from '@/data/stickers';
import { WASHI_ART } from '@/data/washi';
import { oppositeSide, resizeByButton, type PlacedDecoration } from '@/lib/decor/placement';

import { useDecor } from './decor-provider';

const TOOL =
  'px-frame px-frame-sm px-btn m-1 flex h-8 items-center justify-center gap-1 px-2 font-display text-xs font-bold';
const TURN_DEGREES = 15;

const selectionName = (item: PlacedDecoration) =>
  item.kind === 'sticker' ? STICKER_ART[item.slug].label : `${WASHI_ART[item.slug].label} tape`;

function ToolButton({
  label,
  shortcut,
  onClick,
  children,
}: {
  label?: string;
  shortcut?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      data-sound="tick"
      className={TOOL}
      aria-label={label}
      title={shortcut ? `${label} ( ${shortcut} )` : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function SelectionTools() {
  const { items, selectedId, change, toFront, toBack, remove } = useDecor();
  const item = items.find((d) => d.id === selectedId);
  if (!item || item.kind === 'doodle') {
    return (
      <p className="font-hand text-lg leading-tight text-ink-soft">
        Click something on the page to move, turn or resize it.
      </p>
    );
  }
  const isSticker = item.kind === 'sticker';
  const turn = (degrees: number) => change(item.id, { rotation: item.rotation + degrees });
  const resize = (direction: 1 | -1) => change(item.id, resizeByButton(item, direction));

  return (
    <div
      role="group"
      aria-label={`Selected: ${selectionName(item)}`}
      className="flex flex-col gap-1.5 border-t-2 border-dashed border-[#e3d6bc] pt-2"
    >
      <p className="font-display text-sm font-bold text-ink">{selectionName(item)}</p>
      <div className="grid grid-cols-4 gap-1">
        <ToolButton label="Turn left" shortcut="[" onClick={() => turn(-TURN_DEGREES)}>
          <TurnLeftIcon />
        </ToolButton>
        <ToolButton label="Turn right" shortcut="]" onClick={() => turn(TURN_DEGREES)}>
          <TurnRightIcon />
        </ToolButton>
        <ToolButton
          label={isSticker ? 'Smaller' : 'Shorter'}
          shortcut="-"
          onClick={() => resize(-1)}
        >
          −
        </ToolButton>
        <ToolButton label={isSticker ? 'Bigger' : 'Longer'} shortcut="+" onClick={() => resize(1)}>
          +
        </ToolButton>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <ToolButton onClick={() => toFront(item.id)}>To front</ToolButton>
        <ToolButton onClick={() => toBack(item.id)}>To back</ToolButton>
        <ToolButton onClick={() => change(item.id, { side: oppositeSide(item.side) })}>
          Other page
        </ToolButton>
        <button
          type="button"
          className={`${TOOL} bg-[#f8d9d6] hover:bg-[#f4c8c4]`}
          onClick={() => remove(item.id)}
        >
          <TrashIcon /> Remove
        </button>
      </div>
    </div>
  );
}
