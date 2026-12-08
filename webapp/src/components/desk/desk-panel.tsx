import Link from 'next/link';

/**
 * A panel that opens in the journal's place on the desk (search, insights…): the journal's
 * size, a coloured wooden frame with a title band and a way back, and a scrolling paper body.
 */
export function DeskPanel({
  title,
  subtitle,
  icon,
  backHref,
  tone = 'walnut',
  toolbar,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  backHref: string;
  tone?: 'walnut' | 'sky' | 'plum';
  /** Fixed under the title band (e.g. search filters). */
  toolbar?: React.ReactNode;
  children: React.ReactNode;
}) {
  const frame = {
    walnut: 'bg-walnut [--hi:#8e5a33] [--lo:#3f2614]',
    sky: 'bg-[#4f7da3] [--hi:#7eaed6] [--lo:#2f4f6b]',
    plum: 'bg-[#7a5a8c] [--hi:#a888ba] [--lo:#4b3557]',
  }[tone];
  return (
    <div className={`px-frame m-1 flex h-[min(620px,calc(100dvh-230px))] w-full flex-col ${frame}`}>
      <header className="flex items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          {icon}
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-cream [text-shadow:2px_2px_0_rgb(0_0_0/0.3)]">
              {title}
            </h1>
            {subtitle ? (
              <p className="font-display text-xs tracking-[0.12em] text-cream/85 uppercase">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
        <Link
          href={backHref}
          data-sound="tick"
          className="px-frame px-frame-sm px-btn m-1 shrink-0 px-3 py-1 font-display text-sm font-bold"
        >
          ← Back to the journal
        </Link>
      </header>
      {toolbar ? <div className="mx-2.5 mb-1 bg-[#f6ecd6] px-3 py-2">{toolbar}</div> : null}
      <div className="wood-scroll mx-2.5 mb-2.5 min-h-0 flex-1 bg-page px-5 py-4">{children}</div>
    </div>
  );
}
