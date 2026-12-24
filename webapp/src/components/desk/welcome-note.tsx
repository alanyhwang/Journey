export function WelcomeNote({ title, detail }: { title: string; detail: string }) {
  return (
    <section aria-label="Welcome" className="px-frame px-paper m-1 px-4 py-3">
      <h2 className="font-display text-xl leading-tight font-bold text-meadow">{title}</h2>
      <p className="mt-1.5 text-sm leading-snug">{detail}</p>
    </section>
  );
}
