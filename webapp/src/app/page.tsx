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
import { TimezoneSync } from '@/components/journal/timezone-sync';
import { Logo } from '@/components/ui/logo';
import { WoodenLink } from '@/components/ui/wooden-button';
import { welcomeMessage } from '@/lib/welcome';

type Props = { searchParams: Promise<{ month?: string | string[] }> };

/**
 * Welcome screen (plan §2, §3.1): welcome-back reminder, the happy reminder (only here,
 * D25) and the big wall calendar. Phase 4 puts all of this into the seasonal meadow.
 */
export default async function Home({ searchParams }: Props) {
  await connection(); // render per request — this page reads the database

  const user: User | null = await getCurrentUser().catch((error: unknown) => {
    console.error(error);
    return null;
  });
  if (!user) return <NotReady />;

  const today = todayIn(user.timezone);
  const requested = (await searchParams).month;
  const month = typeof requested === 'string' && isIsoMonth(requested) ? requested : monthOf(today);

  const [last, reminder, monthView] = await Promise.all([
    getLastWritten(user),
    pickHappyReminder(user),
    getMonthSummary(user, month),
  ]);
  const welcome = welcomeMessage(last, today, user.name);

  return (
    <main className="mx-auto grid min-h-dvh max-w-[1440px] min-w-[1024px] grid-cols-[minmax(340px,400px)_1fr] gap-10 px-10 py-6">
      <TimezoneSync current={user.timezone} />

      <div className="flex flex-col gap-6 pt-2">
        <Logo />
        <section
          aria-label="Welcome"
          className="flex flex-col items-start gap-4 rounded-hand border-2 border-ink bg-paper p-7 shadow-panel"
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
      </div>

      <div className="flex justify-center pt-1">
        <WallCalendar key={monthView.month} initial={monthView} />
      </div>
    </main>
  );
}

function NotReady() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-8 py-16">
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
