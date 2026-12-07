/**
 * The Journey wordmark (ASSETS.md §1 "Logo"): green Caveat lettering with a soft leaf
 * shadow, a clean eight-ray sun up and to the right, and a leafy vine underline ending
 * in a felt-rose flower. The word stays real text for screen readers.
 */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`relative h-[144px] w-[350px] ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 350 144"
        width="350"
        height="144"
        className="absolute top-0 left-0 overflow-visible"
      >
        <defs>
          <filter id="logo-wobble">
            <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={2} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="2.5" />
          </filter>
        </defs>

        {/* Sun — no wobble: small precise shapes look broken with it. */}
        <g strokeLinecap="round">
          <path
            d="M341 28 L348 28 M334.3 44.3 L339.2 49.2 M318 51 L318 58 M301.7 44.3 L296.8 49.2 M295 28 L288 28 M301.7 11.7 L296.8 6.8 M318 5 L318 -2 M334.3 11.7 L339.2 6.8"
            stroke="#E0A82E"
            strokeWidth="3.5"
            fill="none"
          />
          <circle cx="318" cy="28" r="18" fill="#F6C744" stroke="#4A3527" strokeWidth="2" />
        </g>

        {/* Leafy vine underline */}
        <g filter="url(#logo-wobble)" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M8 130 C58 116 100 142 150 129 C200 116 240 142 290 127 C306 122 318 124 330 118"
            stroke="#4A3527"
            strokeWidth="6"
            fill="none"
          />
          <path
            d="M8 130 C58 116 100 142 150 129 C200 116 240 142 290 127 C306 122 318 124 330 118"
            stroke="#6FAE5B"
            strokeWidth="3"
            fill="none"
          />
          <g stroke="#4A3527" strokeWidth="1.6">
            <ellipse
              cx="56"
              cy="117"
              rx="10"
              ry="4.8"
              fill="#6FAE5B"
              transform="rotate(-30 56 117)"
            />
            <ellipse
              cx="108"
              cy="139"
              rx="10"
              ry="4.8"
              fill="#8CC152"
              transform="rotate(25 108 139)"
            />
            <ellipse
              cx="198"
              cy="118"
              rx="10"
              ry="4.8"
              fill="#6FAE5B"
              transform="rotate(-25 198 118)"
            />
            <ellipse
              cx="250"
              cy="139"
              rx="10"
              ry="4.8"
              fill="#8CC152"
              transform="rotate(20 250 139)"
            />
          </g>
          <g stroke="#4A3527" strokeWidth="1.4" fill="#E58C8A">
            <circle cx="336" cy="108" r="5" />
            <circle cx="344" cy="114" r="5" />
            <circle cx="341" cy="123" r="5" />
            <circle cx="331" cy="123" r="5" />
            <circle cx="328" cy="114" r="5" />
          </g>
          <circle cx="336" cy="116" r="4" fill="#F6C744" stroke="#4A3527" strokeWidth="1.4" />
        </g>
      </svg>

      <h1 className="relative m-0 pt-[30px] pl-2 font-display text-[96px] leading-[0.9] font-bold text-meadow [text-shadow:3px_3px_0_var(--color-leaf-shadow)]">
        Journey
      </h1>
    </div>
  );
}
