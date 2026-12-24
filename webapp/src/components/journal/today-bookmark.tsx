import Link from 'next/link';

export function TodayBookmark({ today }: { today: string }) {
  return (
    <Link
      data-sound="tick"
      href={`/journal/${today}`}
      className="px-frame px-frame-sm m-1 block bg-felt-rose px-3 py-1 font-display text-sm font-bold text-ink [--drop:transparent] hover:brightness-105"
    >
      Today
    </Link>
  );
}
