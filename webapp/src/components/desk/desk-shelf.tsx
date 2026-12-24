import Link from 'next/link';

import { GateIcon } from '@/components/delight/mood-garden';
import { SunshineJarButton } from '@/components/delight/sunshine-jar';
import { ChartIcon, SearchIcon } from '@/components/ui/icons';

const SHELF_LINK =
  'px-frame px-btn m-1 flex items-center justify-center gap-2 px-2 py-1.5 font-display text-sm font-bold';

export function DeskShelf() {
  return (
    <nav aria-label="Desk shelf" className="grid grid-cols-2 gap-x-1">
      <Link href="/garden" data-sound="tick" className={SHELF_LINK}>
        <GateIcon scale={2} />
        Mood garden
      </Link>
      <SunshineJarButton />
      <Link href="/search" data-sound="tick" className={SHELF_LINK}>
        <SearchIcon />
        Search
      </Link>
      <Link href="/insights" data-sound="tick" className={SHELF_LINK}>
        <ChartIcon />
        Insights
      </Link>
    </nav>
  );
}
