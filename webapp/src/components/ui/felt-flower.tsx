/** One felted flower (5 petals + centre). `on` = coloured, otherwise the unrated beige. */
export function FeltFlower({
  on,
  size = 44,
  felt = true,
  color = '#E58C8A',
}: {
  on: boolean;
  size?: number;
  felt?: boolean;
  color?: string;
}) {
  const petal = on ? color : '#E6DCC6';
  const centre = on ? '#F6C744' : '#D4C7AA';
  const filter = felt ? 'url(#felt)' : undefined;
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false">
      <g filter={filter} style={{ fill: petal, transition: 'fill .25s ease' }}>
        <circle cx="24" cy="12.5" r="8.5" />
        <circle cx="35" cy="20.5" r="8.5" />
        <circle cx="30.8" cy="33.5" r="8.5" />
        <circle cx="17.2" cy="33.5" r="8.5" />
        <circle cx="13" cy="20.5" r="8.5" />
      </g>
      <circle
        cx="24"
        cy="24"
        r="6.5"
        filter={filter}
        style={{ fill: centre, transition: 'fill .25s ease' }}
      />
    </svg>
  );
}

/** Read-only row of small flowers, e.g. on entry cards. */
export function FlowerRow({ value, size = 20 }: { value: number | null; size?: number }) {
  if (value === null) return null;
  return (
    <span role="img" aria-label={`Mood ${value} of 5 flowers`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <FeltFlower key={n} on={n <= value} size={size} felt={false} />
      ))}
    </span>
  );
}
