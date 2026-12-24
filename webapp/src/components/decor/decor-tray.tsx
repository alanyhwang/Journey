'use client';

import { createPortal } from 'react-dom';

import { CloseIcon, StickerIcon } from '@/components/ui/icons';

import { useDecor } from './decor-provider';
import { PencilBox } from './pencil-box';
import { SelectionTools } from './selection-tools';
import { StickerShelf } from './sticker-shelf';
import { useTrayShortcuts } from './use-tray-shortcuts';
import { WashiShelf } from './washi-shelf';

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

  useTrayShortcuts();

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
            onClick={() => decor.setTool(t.id)}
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
