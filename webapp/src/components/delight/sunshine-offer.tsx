import { PixelArt } from '@/components/ui/pixel-art';
import { JAR, JAR_COLORS } from '@/lib/pixel/props';

export function SunshineOffer({ onOpen, onLater }: { onOpen: () => void; onLater: () => void }) {
  return (
    <aside
      aria-label="A little sunshine"
      className="reward-pop px-frame pointer-events-auto fixed bottom-4 left-[calc(340px+(100vw-364px)/2)] z-50 m-1 flex max-h-24 w-[min(460px,calc(100vw-380px))] -translate-x-1/2 items-center gap-3 bg-paper p-3"
    >
      <PixelArt grid={JAR} colors={JAR_COLORS} scale={3} className="jar-glow shrink-0" />
      <p className="flex-1 font-hand text-xl leading-tight">
        Want a little sunshine from your past self?
      </p>
      <div className="flex flex-col gap-1">
        <button
          type="button"
          onClick={onOpen}
          className="px-frame px-frame-sm px-wood m-1 px-3 py-1 font-display text-sm font-bold"
        >
          Open the jar
        </button>
        <button
          type="button"
          data-sound="tick"
          onClick={onLater}
          className="px-2 py-0.5 font-display text-xs font-bold text-ink-soft hover:text-ink"
        >
          Not now
        </button>
      </div>
    </aside>
  );
}
