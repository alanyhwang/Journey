import { Logo } from '@/components/ui/logo';

export function JournalNotReady() {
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
