import Link from 'next/link';

/** Compact header version of the logo: "Journey" + the little sun, linking home. */
export function Wordmark() {
  return (
    <Link
      href="/"
      className="relative inline-flex items-start rounded-lg font-display text-5xl leading-none font-bold text-meadow [text-shadow:2px_2px_0_var(--color-leaf-shadow)]"
    >
      Journey
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true" className="-mt-1 ml-0.5">
        <path
          d="M13 1v3 M13 22v3 M1 13h3 M22 13h3 M4.5 4.5l2 2 M19.5 19.5l2 2 M4.5 21.5l2-2 M19.5 6.5l2-2"
          stroke="#E0A82E"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="13" cy="13" r="6.5" fill="#F6C744" stroke="#4A3527" strokeWidth="1.6" />
      </svg>
    </Link>
  );
}
