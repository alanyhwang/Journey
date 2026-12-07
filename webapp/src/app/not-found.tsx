import { WoodenLink } from '@/components/ui/wooden-button';

export default function NotFound() {
  return (
    <main className="pointer-events-auto flex min-h-dvh items-center justify-center px-8">
      <section className="px-frame px-paper flex max-w-xl flex-col items-center gap-4 px-10 py-8 text-center">
        <p className="font-display text-4xl font-bold text-meadow">Hmm, a blank page…</p>
        <p className="font-hand text-2xl">
          That page isn’t in the journal. Let’s head back to today.
        </p>
        <WoodenLink href="/" size="lg">
          Open today’s page
        </WoodenLink>
      </section>
    </main>
  );
}
