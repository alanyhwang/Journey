import {
  getCurrentUser,
  getLastWritten,
  getMonthSummary,
  isIsoMonth,
  monthOf,
  pickHappyReminder,
  todayIn,
  type User,
} from '@journey/backend';
import { connection } from 'next/server';

import { WallCalendar } from '@/components/calendar/wall-calendar';
import { HappyReminderNote } from '@/components/home/happy-reminder-note';
import { HomeView } from '@/components/home/home-view';
import { TimezoneSync } from '@/components/journal/timezone-sync';
import { Logo } from '@/components/ui/logo';
import { WoodenLink } from '@/components/ui/wooden-button';
import { welcomeMessage } from '@/lib/welcome';

type Props = { searchParams: Promise<{ month?: string | string[]; scene?: string | string[] }> };

/**
 * Welcome screen (plan §2, §3.1): welcome-back reminder, the happy reminder (only here,
 * D25) and the big wall calendar, over the meadow — which can be enjoyed on its own in
 * scene mode (HomeView).
 */
export default async function Home({ searchParams }: Props) {
  await connection(); // render per request — this page reads the database

  const user: User | null = await getCurrentUser().catch((error: unknown) => {
    console.error(error);
    return null;
  });
  if (!user) return <NotReady />;

  const today = todayIn(user.timezone);
  const params = await searchParams;
  const requested = params.month;
  const month = typeof requested === 'string' && isIsoMonth(requested) ? requested : monthOf(today);

  const [last, reminder, monthView] = await Promise.all([
    getLastWritten(user),
    pickHappyReminder(user),
    getMonthSummary(user, month),
  ]);
  const welcome = welcomeMessage(last, today, user.name);

  return (
    <>
      <TimezoneSync current={user.timezone} />
      <HomeView
        today={today}
        startInScene={params.scene === '1'}
        aside={
          <>
            <Logo />
            <section
              aria-label="Welcome"
              className="flex flex-col items-start gap-4 rounded-hand border-2 border-ink bg-paper bg-grain p-7 shadow-panel"
            >
              <h1 className="font-display text-[42px] leading-tight font-bold text-meadow">
                {welcome.title}
              </h1>
              <p className="font-hand text-xl leading-relaxed">{welcome.detail}</p>
              <WoodenLink href={`/journal/${today}`} size="lg">
                Open today’s page
              </WoodenLink>
            </section>
            {reminder ? <HappyReminderNote reminder={reminder} today={today} /> : null}
          </>
        }
        calendar={<WallCalendar key={monthView.month} initial={monthView} />}
      />
    </>
  );
}

function NotReady() {
  return (
    <main className="pointer-events-auto mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-8 py-16">
      <Logo />
      <section className="rounded-hand border-2 border-ink bg-paper p-8 shadow-panel">
        <p className="font-display text-5xl font-bold text-meadow">The journal isn’t ready yet.</p>
        <p className="mt-3 font-hand text-xl leading-relaxed">
          Couldn’t reach the database or find the journal owner. Check that Postgres is running and
          run the migrate + seed scripts (see README).
        </p>
      </section>
    </main>
  );
}
