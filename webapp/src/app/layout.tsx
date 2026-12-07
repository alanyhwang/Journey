import {
  DEFAULT_PREFERENCES,
  getCurrentUser,
  getPreferences,
  todayIn,
  type Preferences,
} from '@journey/backend';
import type { Metadata } from 'next';
import { Caveat, Gochi_Hand, Nunito, Patrick_Hand } from 'next/font/google';
import { connection } from 'next/server';

import { BookMemoryProvider } from '@/components/providers/book-memory';
import { ComfortControl } from '@/components/providers/comfort-control';
import { PreferencesProvider } from '@/components/providers/preferences-provider';
import { MeadowScene } from '@/components/scene/meadow-scene';
import { SceneProvider } from '@/components/scene/scene-provider';
import { SvgFilters } from '@/components/ui/svg-filters';
import { positionOfDate } from '@/lib/scene/position';
import type { Hemisphere } from '@/lib/season';

import './globals.css';

const caveat = Caveat({ subsets: ['latin'], variable: '--font-caveat' });
const patrickHand = Patrick_Hand({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-patrick-hand',
});
const gochiHand = Gochi_Hand({ subsets: ['latin'], weight: '400', variable: '--font-gochi-hand' });
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito' });

export const metadata: Metadata = {
  title: 'Journey',
  description: 'A sunny meadow scrapbook for gratitude & gentle reframing.',
};

/** What every page needs from the user: comfort preferences + where "today" is in the year. */
async function loadContext(): Promise<{
  preferences: Preferences;
  today: string;
  hemisphere: Hemisphere;
}> {
  try {
    const user = await getCurrentUser();
    return {
      preferences: await getPreferences(user),
      today: todayIn(user.timezone),
      hemisphere: user.hemisphere,
    };
  } catch {
    // The page itself explains a missing database.
    return { preferences: DEFAULT_PREFERENCES, today: todayIn('UTC'), hemisphere: 'northern' };
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // per request (and per user later)
  const { preferences, today, hemisphere } = await loadContext();

  return (
    <html
      lang="en"
      data-reduced-motion={String(preferences.reducedMotion)}
      className={`${caveat.variable} ${patrickHand.variable} ${gochiHand.variable} ${nunito.variable}`}
    >
      <body className="min-h-dvh antialiased">
        <SvgFilters />
        <PreferencesProvider initial={preferences}>
          <SceneProvider todayPosition={positionOfDate(today)} hemisphere={hemisphere}>
            {/* The meadow lives behind every page and persists across navigations. */}
            <MeadowScene />
            {/* Click-through, so the meadow (animals, scene objects) stays clickable around the
                page; each page's own interactive area opts back in with pointer-events-auto. */}
            <div className="pointer-events-none relative z-10">
              <BookMemoryProvider>{children}</BookMemoryProvider>
            </div>
          </SceneProvider>
          <ComfortControl />
        </PreferencesProvider>
      </body>
    </html>
  );
}
