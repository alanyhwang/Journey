/**
 * One page of the open journal: a paper sheet with a title row and a wooden-scroll body
 * (plan D6). The inner edge carries a soft spine shadow.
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
      ? 'rounded-l-[18px] rounded-r-[4px] shadow-[inset_-22px_0_26px_-22px_rgb(74_53_39/0.45)]'
      : 'rounded-r-[18px] rounded-l-[4px] shadow-[inset_22px_0_26px_-22px_rgb(74_53_39/0.45)]';

  return (
    <section
      aria-label={title}
      className={`flex min-h-0 flex-1 flex-col bg-page bg-grain ${spine}`}
    >
      <header className="flex items-center justify-between gap-4 px-8 pt-5 pb-3">
        <h2 className="flex items-center gap-3 font-display text-4xl font-bold text-ink">
          {icon}
          {title}
        </h2>
        {action}
      </header>
      <div className="wood-scroll min-h-0 flex-1 px-8 pt-2 pb-8">{children}</div>
    </section>
  );
}
