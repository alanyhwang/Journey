import { PENCIL_COLORS, PENCIL_SIZES } from '@journey/backend/shared';

import { EraserIcon, PencilIcon, RedoIcon, UndoIcon } from '@/components/ui/icons';
import { PENCIL_HEX, PENCIL_LABELS } from '@/lib/decor/doodle';

import { useDecor, type Pencil } from './decor-provider';

const CHIP =
  'px-frame px-frame-sm px-btn m-1 flex h-9 flex-1 items-center justify-center gap-1.5 px-2 font-display text-xs font-bold aria-checked:bg-sunshine aria-pressed:bg-sunshine';

export function PencilBox() {
  const { pencil, setPencil, tool, setTool, undo, redo, canUndo, canRedo } = useDecor();
  const pickPencil = (change: Partial<Pencil>) => {
    setPencil({ ...pencil, ...change });
    setTool('pencil');
  };
  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Tool" className="flex gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={tool === 'pencil'}
          data-sound="tick"
          onClick={() => setTool('pencil')}
          className={CHIP}
        >
          <PencilIcon /> Pencil
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={tool === 'eraser'}
          data-sound="tick"
          onClick={() => setTool('eraser')}
          className={CHIP}
        >
          <EraserIcon /> Eraser
        </button>
      </div>

      <div role="radiogroup" aria-label="Pencil colour" className="grid grid-cols-6 gap-1.5">
        {PENCIL_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={pencil.color === color}
            aria-label={PENCIL_LABELS[color]}
            title={PENCIL_LABELS[color]}
            data-sound="tick"
            onClick={() => pickPencil({ color })}
            className="m-0.5 aspect-square border-[3px] border-ink shadow-[inset_-3px_-3px_0_rgb(0_0_0/0.18)] aria-checked:outline-3 aria-checked:outline-offset-2 aria-checked:outline-ink aria-checked:outline-dashed"
            style={{ backgroundColor: PENCIL_HEX[color] }}
          />
        ))}
      </div>

      <div role="radiogroup" aria-label="Pencil size" className="flex gap-2">
        {PENCIL_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            role="radio"
            aria-checked={pencil.size === size}
            data-sound="tick"
            onClick={() => pickPencil({ size })}
            className={CHIP}
          >
            <span aria-hidden="true" className="bg-ink" style={{ width: 18, height: size * 3 }} />
            {size === 1 ? 'Fine' : 'Bold'}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          data-sound="tick"
          disabled={!canUndo}
          onClick={undo}
          aria-keyshortcuts="Control+Z"
          className={CHIP}
        >
          <UndoIcon /> Undo
        </button>
        <button
          type="button"
          data-sound="tick"
          disabled={!canRedo}
          onClick={redo}
          aria-keyshortcuts="Control+Y"
          className={CHIP}
        >
          <RedoIcon /> Redo
        </button>
      </div>

      <p className="font-hand text-lg leading-tight text-ink-soft">
        Draw anywhere on either page. The eraser rubs out just what it passes over.
      </p>
    </div>
  );
}
