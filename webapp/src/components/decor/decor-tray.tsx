'use client';

import {
  PENCIL_COLORS,
  STICKER_CATEGORIES,
  STICKER_SLUGS,
  WASHI_SLUGS,
  type DecorationView,
  type PageSide,
  type StickerCategory,
  type StickerSlug,
  type WashiSlug,
} from '@journey/backend/shared';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';

import { useRewards } from '@/components/delight/rewards';
import { usePreferences } from '@/components/providers/preferences-provider';
import {
  CloseIcon,
  EraserIcon,
  PencilIcon,
  RedoIcon,
  StickerIcon,
  TrashIcon,
  TurnLeftIcon,
  TurnRightIcon,
  UndoIcon,
} from '@/components/ui/icons';
import { CATEGORY_LABELS, STICKER_ART } from '@/data/stickers';
import { WASHI_ART } from '@/data/washi';
import { PENCIL_HEX, PENCIL_LABELS } from '@/lib/decor/doodle';

import { StickerImage, WashiStrip } from './decor-art';
import { useDecor, type DecorTool } from './decor-provider';

/**
 * The decorate drawer (plan §3.5): while decorating it takes the calendar's place in the
 * sidebar (DeskShell's `[data-decor-slot]`). Stickers and tape can be dragged onto either
 * page, or clicked to add them to the page last worked on; the pencil and eraser draw on
 * the pages directly.
 */
export function DecorTray() {
  const decor = useDecor();
  const slot = decor.decorating ? document.querySelector('[data-decor-slot]') : null;
  if (!slot) return null;
  return createPortal(<Tray />, slot);
}

const TABS: { id: 'stickers' | 'washi' | 'pencil'; label: string }[] = [
  { id: 'stickers', label: 'Stickers' },
  { id: 'washi', label: 'Washi' },
  { id: 'pencil', label: 'Pencil' },
];

function Tray() {
  const decor = useDecor();
  const tab = decor.tool === 'eraser' ? 'pencil' : decor.tool;
  const { setDecorating, undo, redo, tool } = decor;

  // Esc puts the drawer away (once nothing is selected); Ctrl+Z / Ctrl+Y undo pencil work.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) setDecorating(false);
      if ((tool === 'pencil' || tool === 'eraser') && (e.ctrlKey || e.metaKey)) {
        const key = e.key.toLowerCase();
        if (key === 'z' && !e.shiftKey) undo();
        else if (key === 'y' || (key === 'z' && e.shiftKey)) redo();
        else return;
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDecorating, undo, redo, tool]);

  return (
    <section
      data-decor-tray
      aria-label="Decorate this page"
      className="px-frame m-1 flex min-h-0 flex-1 flex-col gap-3 bg-paper p-3"
    >
      <header className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
          <StickerIcon />
          Decorate
        </h2>
        <button
          type="button"
          data-sound="wood"
          onClick={() => decor.setDecorating(false)}
          className="px-frame px-frame-sm px-wood m-1 flex items-center gap-1.5 px-3 py-1 font-display text-base font-bold"
        >
          Done
        </button>
      </header>

      <div role="tablist" aria-label="Decorations" className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            data-sound="tick"
            onClick={() => decor.setTool(t.id as DecorTool)}
            className="px-frame px-frame-sm px-btn m-1 flex-1 py-1 font-display text-sm font-bold aria-selected:bg-sunshine"
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        aria-label={TABS.find((t) => t.id === tab)?.label}
        className="wood-scroll -mx-1 min-h-0 flex-1 px-1"
      >
        {tab === 'stickers' ? <StickerShelf /> : null}
        {tab === 'washi' ? <WashiShelf /> : null}
        {tab === 'pencil' ? <PencilBox /> : null}
      </div>

      {tab !== 'pencil' ? <SelectionTools /> : null}

      {decor.error ? (
        <p role="alert" className="font-hand text-lg leading-tight text-[#a0453f]">
          {decor.error}
        </p>
      ) : null}
    </section>
  );
}

// ── adding stickers and tape ─────────────────────────────────────────────────

type Pick = { kind: 'sticker'; slug: StickerSlug } | { kind: 'washi'; slug: WashiSlug };

/** Somewhere near the middle of the page, so clicked-in things don't stack exactly. */
const somewhere = () => ({
  x: Math.round(35 + Math.random() * 30),
  y: Math.round(30 + Math.random() * 35),
});

/** Which open page is under the pointer, and where on it (in page percentages). */
function pageAt(x: number, y: number): { side: PageSide; x: number; y: number } | null {
  for (const el of document.querySelectorAll<HTMLElement>('[data-decor-layer][data-active]')) {
    const r = el.getBoundingClientRect();
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
      return {
        side: el.dataset.decorLayer as PageSide,
        x: Math.round(((x - r.left) / r.width) * 10000) / 100,
        y: Math.round(((y - r.top) / r.height) * 10000) / 100,
      };
    }
  }
  return null;
}

/** Drag from the drawer onto a page (or click to add). Returns props for the drawer item. */
function usePlace(pick: Pick) {
  const decor = useDecor();
  const { play } = usePreferences();
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const press = useRef<{ x: number; y: number; dragging: boolean } | null>(null);
  const skipClick = useRef(false);

  const props = {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      press.current = { x: e.clientX, y: e.clientY, dragging: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      const p = press.current;
      if (!p) return;
      if (!p.dragging && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 5) {
        p.dragging = true;
        play('peel');
      }
      if (p.dragging) setGhost({ x: e.clientX, y: e.clientY });
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      const p = press.current;
      press.current = null;
      setGhost(null);
      if (!p?.dragging) return;
      skipClick.current = true;
      const spot = pageAt(e.clientX, e.clientY);
      if (spot) decor.add({ ...pick, ...spot });
    },
    onPointerCancel: () => {
      press.current = null;
      setGhost(null);
    },
    onClick: () => {
      if (skipClick.current) {
        skipClick.current = false;
        return;
      }
      play('peel');
      decor.add({ ...pick, side: decor.targetSide, ...somewhere() });
    },
  };

  const preview = ghost
    ? createPortal(
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[100] -translate-x-1/2 -translate-y-1/2 rotate-[-6deg]"
          style={{ left: ghost.x, top: ghost.y, width: pick.kind === 'sticker' ? 72 : 160 }}
        >
          {pick.kind === 'sticker' ? (
            <StickerImage slug={pick.slug} />
          ) : (
            <WashiStrip slug={pick.slug} className="h-7 w-full" />
          )}
        </div>,
        document.body,
      )
    : null;

  return { props, preview };
}

function StickerShelf() {
  const [category, setCategory] = useState<StickerCategory>('cats');
  const [hint, setHint] = useState<{ slug: StickerSlug; text: string } | null>(null);
  const { isUnlocked } = useRewards();
  const slugs = STICKER_SLUGS.filter((s) => STICKER_ART[s].category === category);
  const found = STICKER_SLUGS.filter(isUnlocked).length;
  return (
    <div className="flex flex-col gap-3">
      <p className="font-display text-xs tracking-[0.1em] text-ink-soft uppercase">
        {found} of {STICKER_SLUGS.length} friends found
      </p>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Sticker kind">
        {STICKER_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={category === c}
            data-sound="tick"
            onClick={() => {
              setCategory(c);
              setHint(null);
            }}
            className="px-frame px-frame-sm px-btn m-1 px-2 py-0.5 font-display text-xs font-bold aria-checked:bg-leaf-shadow"
          >
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <ul className="grid grid-cols-4 gap-1.5">
        {slugs.map((slug) => (
          <li key={slug}>
            {isUnlocked(slug) ? (
              <ShelfSticker slug={slug} />
            ) : (
              <LockedSticker slug={slug} onAsk={(text) => setHint({ slug, text })} />
            )}
          </li>
        ))}
      </ul>
      {hint ? (
        <p role="status" className="font-hand text-lg leading-tight text-[#6b4f8f]">
          🔒 {hint.text}
        </p>
      ) : null}
      <PlacementHint />
    </div>
  );
}

/** A sticker still to be found: a soft silhouette; clicking it tells you how to meet it. */
function LockedSticker({ slug, onAsk }: { slug: StickerSlug; onAsk: (hint: string) => void }) {
  const { hintFor } = useRewards();
  const hint = hintFor(slug) ?? 'Keep journalling to meet this friend';
  return (
    <button
      type="button"
      data-sound="tick"
      data-locked-sticker={slug}
      aria-label={`Locked sticker. ${hint}`}
      title={hint}
      onClick={() => onAsk(hint)}
      className="flex aspect-square w-full cursor-help items-center justify-center p-1 hover:bg-[#f3e6cf] focus-visible:outline-3 focus-visible:outline-meadow"
    >
      <StickerImage slug={slug} silhouette className="max-h-full" />
    </button>
  );
}

function ShelfSticker({ slug }: { slug: StickerSlug }) {
  const { props, preview } = usePlace({ kind: 'sticker', slug });
  const label = STICKER_ART[slug].label;
  return (
    <>
      <button
        type="button"
        data-shelf-sticker={slug}
        aria-label={`Add ${label} sticker`}
        title={label}
        {...props}
        className="flex aspect-square w-full cursor-grab touch-none items-center justify-center p-1 hover:bg-[#f3e6cf] focus-visible:outline-3 focus-visible:outline-meadow active:cursor-grabbing"
      >
        <StickerImage slug={slug} className="max-h-full" />
      </button>
      {preview}
    </>
  );
}

function WashiShelf() {
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {WASHI_SLUGS.map((slug) => (
          <li key={slug}>
            <ShelfWashi slug={slug} />
          </li>
        ))}
      </ul>
      <PlacementHint />
    </div>
  );
}

function ShelfWashi({ slug }: { slug: WashiSlug }) {
  const { props, preview } = usePlace({ kind: 'washi', slug });
  const label = WASHI_ART[slug].label;
  return (
    <>
      <button
        type="button"
        data-shelf-washi={slug}
        aria-label={`Add ${label} washi tape`}
        {...props}
        className="flex w-full cursor-grab touch-none items-center gap-3 p-1 text-left hover:bg-[#f3e6cf] focus-visible:outline-3 focus-visible:outline-meadow active:cursor-grabbing"
      >
        <WashiStrip slug={slug} className="h-6 w-24 shrink-0" />
        <span className="font-hand text-xl leading-none">{label}</span>
      </button>
      {preview}
    </>
  );
}

function PlacementHint() {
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

// ── the selected sticker / tape ──────────────────────────────────────────────

function selectionName(item: DecorationView): string {
  if (item.kind === 'sticker') return STICKER_ART[item.slug].label;
  if (item.kind === 'washi') return `${WASHI_ART[item.slug].label} tape`;
  return 'Doodles';
}

function SelectionTools() {
  const decor = useDecor();
  const item = decor.items.find((d) => d.id === decor.selectedId);
  if (!item || item.kind === 'doodle') {
    return (
      <p className="font-hand text-lg leading-tight text-ink-soft">
        Click something on the page to move, turn or resize it.
      </p>
    );
  }
  const sticker = item.kind === 'sticker';
  const btn =
    'px-frame px-frame-sm px-btn m-1 flex h-8 items-center justify-center gap-1 px-2 font-display text-xs font-bold';
  return (
    <div
      role="group"
      aria-label={`Selected: ${selectionName(item)}`}
      className="flex flex-col gap-1.5 border-t-2 border-dashed border-[#e3d6bc] pt-2"
    >
      <p className="font-display text-sm font-bold text-ink">{selectionName(item)}</p>
      <div className="grid grid-cols-4 gap-1">
        <button
          type="button"
          data-sound="tick"
          className={btn}
          aria-label="Turn left"
          title="Turn left ( [ )"
          onClick={() => decor.change(item.id, { rotation: item.rotation - 15 })}
        >
          <TurnLeftIcon />
        </button>
        <button
          type="button"
          data-sound="tick"
          className={btn}
          aria-label="Turn right"
          title="Turn right ( ] )"
          onClick={() => decor.change(item.id, { rotation: item.rotation + 15 })}
        >
          <TurnRightIcon />
        </button>
        <button
          type="button"
          data-sound="tick"
          className={btn}
          aria-label={sticker ? 'Smaller' : 'Shorter'}
          title={sticker ? 'Smaller ( - )' : 'Shorter ( - )'}
          onClick={() =>
            decor.change(
              item.id,
              sticker
                ? { scale: Math.max(0.4, Math.round((item.scale - 0.15) * 100) / 100) }
                : { length: Math.max(8, item.length - 8) },
            )
          }
        >
          −
        </button>
        <button
          type="button"
          data-sound="tick"
          className={btn}
          aria-label={sticker ? 'Bigger' : 'Longer'}
          title={sticker ? 'Bigger ( + )' : 'Longer ( + )'}
          onClick={() =>
            decor.change(
              item.id,
              sticker
                ? { scale: Math.min(3, Math.round((item.scale + 0.15) * 100) / 100) }
                : { length: Math.min(140, item.length + 8) },
            )
          }
        >
          +
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          data-sound="tick"
          className={btn}
          onClick={() => decor.toFront(item.id)}
        >
          To front
        </button>
        <button
          type="button"
          data-sound="tick"
          className={btn}
          onClick={() => decor.toBack(item.id)}
        >
          To back
        </button>
        <button
          type="button"
          data-sound="tick"
          className={btn}
          onClick={() => decor.change(item.id, { side: item.side === 'left' ? 'right' : 'left' })}
        >
          Other page
        </button>
        <button
          type="button"
          className={`${btn} bg-[#f8d9d6] hover:bg-[#f4c8c4]`}
          onClick={() => decor.remove(item.id)}
        >
          <TrashIcon /> Remove
        </button>
      </div>
    </div>
  );
}

// ── pencil ───────────────────────────────────────────────────────────────────

function PencilBox() {
  const decor = useDecor();
  const { pencil, setPencil, tool, setTool } = decor;
  const chip =
    'px-frame px-frame-sm px-btn m-1 flex h-9 flex-1 items-center justify-center gap-1.5 px-2 font-display text-xs font-bold aria-checked:bg-sunshine aria-pressed:bg-sunshine';
  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Tool" className="flex gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={tool === 'pencil'}
          data-sound="tick"
          onClick={() => setTool('pencil')}
          className={chip}
        >
          <PencilIcon /> Pencil
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={tool === 'eraser'}
          data-sound="tick"
          onClick={() => setTool('eraser')}
          className={chip}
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
            onClick={() => {
              setPencil({ ...pencil, color });
              setTool('pencil');
            }}
            className="m-0.5 aspect-square border-[3px] border-ink shadow-[inset_-3px_-3px_0_rgb(0_0_0/0.18)] aria-checked:outline-3 aria-checked:outline-offset-2 aria-checked:outline-ink aria-checked:outline-dashed"
            style={{ backgroundColor: PENCIL_HEX[color] }}
          />
        ))}
      </div>

      <div role="radiogroup" aria-label="Pencil size" className="flex gap-2">
        {([1, 2] as const).map((size) => (
          <button
            key={size}
            type="button"
            role="radio"
            aria-checked={pencil.size === size}
            data-sound="tick"
            onClick={() => {
              setPencil({ ...pencil, size });
              setTool('pencil');
            }}
            className={chip}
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
          disabled={!decor.canUndo}
          onClick={decor.undo}
          aria-keyshortcuts="Control+Z"
          className={chip}
        >
          <UndoIcon /> Undo
        </button>
        <button
          type="button"
          data-sound="tick"
          disabled={!decor.canRedo}
          onClick={decor.redo}
          aria-keyshortcuts="Control+Y"
          className={chip}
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

/** The "Decorate" button on the journal's cover band. */
export function DecorToggle() {
  const decor = useDecor();
  return (
    <button
      type="button"
      data-sound="tick"
      aria-pressed={decor.decorating}
      disabled={!decor.canDecorate}
      title={
        decor.canDecorate
          ? 'Stickers, washi tape and doodles'
          : 'Write something first, then decorate this page'
      }
      onClick={() => decor.setDecorating(!decor.decorating)}
      className="px-frame px-frame-sm m-1 flex items-center gap-1.5 bg-leaf-shadow px-2.5 py-1 font-display text-sm font-bold text-ink [--drop:transparent] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:bg-sunshine"
    >
      {decor.decorating ? <CloseIcon /> : <StickerIcon />}
      {decor.decorating ? 'Done' : 'Decorate'}
    </button>
  );
}
