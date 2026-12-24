import type { KeyboardEvent, PointerEvent } from 'react';

import { STICKER_ART } from '@/data/stickers';
import { WASHI_ART } from '@/data/washi';
import { keyIntent, type PlacedDecoration } from '@/lib/decor/placement';

import { StickerImage, WashiStrip } from './decor-art';
import { useOptionalDecor } from './decor-provider';
import { placedStyle } from './placed-style';
import { useItemDrag } from './use-item-drag';

const KEY_SHORTCUTS = 'ArrowUp ArrowDown ArrowLeft ArrowRight [ ] - + Delete PageUp PageDown';

function itemLabel(item: PlacedDecoration): string {
  return item.kind === 'sticker'
    ? `${STICKER_ART[item.slug].label} sticker`
    : `${WASHI_ART[item.slug].label} washi tape`;
}

function useItemKeys(item: PlacedDecoration) {
  const decor = useOptionalDecor();
  return (e: KeyboardEvent<HTMLElement>) => {
    if (!decor || e.target !== e.currentTarget) return;
    const intent = keyIntent(item, e);
    if (!intent) return;
    e.preventDefault();
    e.stopPropagation();
    switch (intent.type) {
      case 'change':
        return decor.change(item.id, intent.patch);
      case 'remove':
        return decor.remove(item.id);
      case 'to-front':
        return decor.toFront(item.id);
      case 'to-back':
        return decor.toBack(item.id);
      case 'deselect':
        return decor.select(null);
    }
  };
}

export function PlacedItem({
  item,
  z,
  interactive,
}: {
  item: PlacedDecoration;
  z: number;
  interactive: boolean;
}) {
  const decor = useOptionalDecor();
  const { nodeRef, startDrag, moveDrag, endDrag } = useItemDrag(item, z);
  const onKeyDown = useItemKeys(item);
  const selected = interactive && decor?.selectedId === item.id;
  const interaction = interactive
    ? {
        role: 'button',
        tabIndex: 0,
        'aria-label': itemLabel(item),
        'aria-pressed': selected,
        'aria-keyshortcuts': KEY_SHORTCUTS,
        onPointerDown: startDrag('move'),
        onPointerMove: moveDrag,
        onPointerUp: endDrag,
        onPointerCancel: endDrag,
        onKeyDown,
        onFocus: () => decor?.select(item.id),
      }
    : {};

  return (
    <div
      ref={nodeRef}
      data-decoration={item.kind}
      data-slug={item.slug}
      data-selected={selected ? '' : undefined}
      {...interaction}
      className={`absolute touch-none ${
        interactive ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : ''
      } outline-none data-selected:outline-2 data-selected:outline-offset-4 data-selected:outline-ink data-selected:outline-dashed ${
        decor?.freshlyStuckId === item.id ? 'decor-stick' : ''
      }`}
      style={placedStyle(item, z)}
    >
      {item.kind === 'sticker' ? (
        <StickerImage slug={item.slug} />
      ) : (
        <WashiStrip slug={item.slug} className="size-full" />
      )}
      {selected ? (
        <>
          <Handle
            label="Turn"
            className="-top-7 left-1/2 -translate-x-1/2 cursor-alias rounded-full"
            onPointerDown={startDrag('rotate')}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
          />
          {item.kind === 'sticker' ? (
            <Handle
              label="Resize"
              className="-right-3 -bottom-3 cursor-nwse-resize"
              onPointerDown={startDrag('scale')}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
            />
          ) : (
            <Handle
              label="Stretch"
              className="top-1/2 -right-3 -translate-y-1/2 cursor-ew-resize"
              onPointerDown={startDrag('stretch')}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
            />
          )}
        </>
      ) : null}
    </div>
  );
}

function Handle({
  label,
  className,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: {
  label: string;
  className: string;
  onPointerDown: (e: PointerEvent<HTMLElement>) => void;
  onPointerMove: (e: PointerEvent<HTMLElement>) => void;
  onPointerUp: (e: PointerEvent<HTMLElement>) => void;
}) {
  return (
    <span
      data-handle={label.toLowerCase()}
      title={label}
      aria-hidden="true"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={`absolute size-4 touch-none border-2 border-ink bg-sunshine shadow-[2px_2px_0_rgb(58_42_30/0.3)] ${className}`}
    />
  );
}
