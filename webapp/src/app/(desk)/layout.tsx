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
import { RewardsProvider } from '@/components/delight/rewards';
import { SunshineProvider } from '@/components/delight/sunshine-jar';
import { DeskShelf } from '@/components/desk/desk-shelf';
import { DeskShell } from '@/components/desk/desk-shell';
import { HappyReminderNote } from '@/components/desk/happy-reminder-note';
import { JournalNotReady } from '@/components/desk/journal-not-ready';
import { WelcomeNote } from '@/components/desk/welcome-note';
import { AiStatusProvider } from '@/components/providers/ai-status';
import { TimezoneSync } from '@/components/journal/timezone-sync';
import { UndoProvider } from '@/components/journal/undo-toast';
import { Logo } from '@/components/ui/logo';
import { welcomeMessage } from '@/lib/welcome';

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  await connection();

  const user: User | null = await getCurrentUser().catch((error: unknown) => {
    console.error(error);
    return null;
  });
  if (!user) return <JournalNotReady />;

  const today = todayIn(user.timezone);
  const [last, reminder, month, rewards, ai] = await Promise.all([
    getLastWritten(user),
    pickHappyReminder(user),
    getMonthSummary(user, monthOf(today)),
    getRewards(user),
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
                  <DeskShelf />
                  <HappyReminderNote
                    reminder={reminder}
                    today={today}
                    fallback={<WelcomeNote title={welcome.title} detail={welcome.detail} />}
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
