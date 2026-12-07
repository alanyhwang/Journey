import { WoodenLink } from '@/components/ui/wooden-button';

export default function NotFound() {
  return (
    <main className="pointer-events-auto mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-6 px-8 text-center">
      <p className="font-display text-6xl font-bold text-meadow">Hmm, a blank page…</p>
      <p className="font-hand text-2xl">
        That page isn’t in the journal. Let’s head back to today.
      </p>
      <WoodenLink href="/journal" size="lg">
        Open today’s page
      </WoodenLink>
    </main>
  );
}
