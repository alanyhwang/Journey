import { getCurrentUser } from '@journey/backend';
import { connection } from 'next/server';

import { Logo } from '@/components/ui/logo';

/**
 * Phase 0 placeholder home. Proves the stack end-to-end: fonts + tokens render,
 * the database is reachable, and the seeded journal owner is found.
 * The meadow, calendar and journal replace this in phases 1–4.
 */
export default async function Home() {
  await connection(); // render per request — this page reads the database

  let greeting: string;
  let status: 'ok' | 'error';
  try {
    const user = await getCurrentUser();
    greeting = `Welcome, ${user.name}!`;
    status = 'ok';
  } catch (error) {
    greeting = 'The journal isn’t ready yet.';
    status = 'error';
    console.error(error);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-8 py-16">
      <Logo />
      <section className="rounded-[18px_26px_16px_24px/24px_16px_26px_18px] border-2 border-ink bg-paper p-8 shadow-[4px_5px_0_rgba(74,53,39,0.12)]">
        <p className="font-display text-5xl font-bold text-meadow">{greeting}</p>
        <p className="mt-3 font-hand text-xl leading-relaxed">
          {status === 'ok'
            ? 'The journal is set up and the database is connected. The meadow, calendar and journal arrive in the next phases.'
            : 'Couldn’t reach the database or find the journal owner. Check that Postgres is running and run the migrate + seed scripts (see README).'}
        </p>
        <p className="mt-6 text-xs font-extrabold tracking-[0.14em] text-ink-soft uppercase">
          Phase 0 · stack check
        </p>
      </section>
    </main>
  );
}
