/**
 * One page of the open journal: a paper sheet with a title row and a scrolling body
 * (plan D6). The inner edge carries a stepped pixel shadow toward the spine.
 */
export function JournalPage({
  side,
  title,
  icon,
  action,
  children,
}: {
  side: 'left' | 'right';
  title: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const spine =
    side === 'left'
      ? 'bg-[linear-gradient(270deg,#e9dcc0_0_6px,#f3ead6_6px_12px,transparent_12px)]'
      : 'bg-[linear-gradient(90deg,#e9dcc0_0_6px,#f3ead6_6px_12px,transparent_12px)]';

  return (
    <section aria-label={title} className={`flex min-h-0 flex-1 flex-col bg-page ${spine}`}>
      <header className="flex items-center justify-between gap-4 border-b-2 border-dashed border-[#e3d6bc] px-5 pt-3 pb-2">
        <h2 className="flex items-center gap-2.5 font-display text-2xl font-bold text-ink">
          {icon}
          {title}
        </h2>
        {action}
      </header>
      <div className="wood-scroll min-h-0 flex-1 px-5 pt-4 pb-6">{children}</div>
    </section>
  );
}
