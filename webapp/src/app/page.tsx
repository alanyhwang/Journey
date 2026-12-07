import { getCurrentUser, type User } from '@journey/backend';
import { connection } from 'next/server';

import { TimezoneSync } from '@/components/journal/timezone-sync';
import { Logo } from '@/components/ui/logo';
import { WoodenLink } from '@/components/ui/wooden-button';

/**
 * Interim home (phase 1): a warm welcome and a way into today's page.
 * Phase 2 replaces this with the welcome-back reminder + flipping calendar,
 * phase 4 with the full meadow scene.
 */
export default async function Home() {
  await connection(); // render per request — this page reads the database

  const user: User | null = await getCurrentUser().catch((error: unknown) => {
    console.error(error);
    return null;
  });

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-8 py-16">
      <Logo />
      {user ? (
        <section className="flex flex-col items-start gap-5 rounded-hand border-2 border-ink bg-paper p-8 shadow-panel">
          <TimezoneSync current={user.timezone} />
          <p className="font-display text-5xl font-bold text-meadow">Welcome, {user.name}!</p>
          <p className="font-hand text-xl leading-relaxed">
            Your journal is ready. Jot down something good, or look at a hard moment from a kinder
            angle.
          </p>
          <WoodenLink href="/journal" size="lg">
            Open today’s page
          </WoodenLink>
        </section>
      ) : (
        <section className="rounded-hand border-2 border-ink bg-paper p-8 shadow-panel">
          <p className="font-display text-5xl font-bold text-meadow">
            The journal isn’t ready yet.
          </p>
          <p className="mt-3 font-hand text-xl leading-relaxed">
            Couldn’t reach the database or find the journal owner. Check that Postgres is running
            and run the migrate + seed scripts (see README).
          </p>
        </section>
      )}
    </main>
  );
}
