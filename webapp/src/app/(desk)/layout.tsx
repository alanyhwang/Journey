import {
  getAiStatus,
  getCurrentUser,
  getLastWritten,
  getMonthSummary,
  getRewards,
  monthOf,
  pickHappyReminder,
  todayIn,
  type User,
} from '@journey/backend';
import { connection } from 'next/server';

import { MiniCalendar } from '@/components/calendar/mini-calendar';
import { GateIcon } from '@/components/delight/mood-garden';
import { RewardsProvider } from '@/components/delight/rewards';
import { SunshineJarButton, SunshineProvider } from '@/components/delight/sunshine-jar';
import { DeskShell } from '@/components/desk/desk-shell';
import { HappyReminderNote } from '@/components/desk/happy-reminder-note';
import { AiStatusProvider } from '@/components/providers/ai-status';
import { TimezoneSync } from '@/components/journal/timezone-sync';
import { UndoProvider } from '@/components/journal/undo-toast';
import { ChartIcon, SearchIcon } from '@/components/ui/icons';
import { Logo } from '@/components/ui/logo';
import { welcomeMessage } from '@/lib/welcome';
import Link from 'next/link';

/**
 * The desk (plan §2, §3.1): a tall sidebar on the left — logo, welcome, the month calendar
 * and the happy reminder — and the open journal on the right, with the meadow showing all
 * around. The layout persists while you move between days, so the calendar keeps its
 * month and only the journal's pages turn.
 */
const SHELF =
  'px-frame px-btn m-1 flex items-center justify-center gap-2 px-2 py-1.5 font-display text-sm font-bold';

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  await connection(); // per request — reads the database

  const user: User | null = await getCurrentUser().catch((error: unknown) => {
    console.error(error);
    return null;
  });
  if (!user) return <NotReady />;

  const today = todayIn(user.timezone);
  const [last, reminder, month, rewards, ai] = await Promise.all([
    getLastWritten(user),
    pickHappyReminder(user),
    getMonthSummary(user, monthOf(today)),
    getRewards(user),
    // AI being unavailable must never break the journal.
    getAiStatus(user).catch((error: unknown) => {
      console.error('AI status unavailable:', (error as Error).name);
      return null;
    }),
  ]);
  const welcome = welcomeMessage(last, today, user.name);

  return (
    <UndoProvider>
      <RewardsProvider rewards={rewards}>
        <SunshineProvider today={today}>
          <AiStatusProvider status={ai}>
            <TimezoneSync current={user.timezone} />
            <DeskShell
              today={today}
              sidebar={
                <>
                  <Logo />
                  <MiniCalendar initial={month} />
                  {/* The desk's little shelf (phase 7): the mood garden and the sunshine jar. */}
                  <nav aria-label="Desk shelf" className="grid grid-cols-2 gap-x-1">
                    <Link href="/garden" data-sound="tick" className={SHELF}>
                      <GateIcon scale={2} />
                      Mood garden
                    </Link>
                    <SunshineJarButton />
                    <Link href="/search" data-sound="tick" className={SHELF}>
                      <SearchIcon />
                      Search
                    </Link>
                    <Link href="/insights" data-sound="tick" className={SHELF}>
                      <ChartIcon />
                      Insights
                    </Link>
                  </nav>
                  {/* One note at a time: the happy reminder, or else the welcome note. */}
                  <HappyReminderNote
                    reminder={reminder}
                    today={today}
                    fallback={
                      <section aria-label="Welcome" className="px-frame px-paper m-1 px-4 py-3">
                        <h2 className="font-display text-xl leading-tight font-bold text-meadow">
                          {welcome.title}
                        </h2>
                        <p className="mt-1.5 text-sm leading-snug">{welcome.detail}</p>
                      </section>
                    }
                  />
                </>
              }
            >
              {children}
            </DeskShell>
          </AiStatusProvider>
        </SunshineProvider>
      </RewardsProvider>
    </UndoProvider>
  );
}

function NotReady() {
  return (
    <main className="pointer-events-auto mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 px-8 py-16">
      <Logo />
      <section className="px-frame px-paper p-8">
        <p className="font-display text-3xl font-bold text-meadow">The journal isn’t ready yet.</p>
        <p className="mt-3 font-hand text-2xl leading-snug">
          Couldn’t reach the database or find the journal owner. Check that Postgres is running and
          run the migrate + seed scripts (see README).
        </p>
      </section>
    </main>
  );
}
