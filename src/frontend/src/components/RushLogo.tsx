/**
 * RUSH brand logo components — three variants.
 * All inline SVG, neon orange (#FF6500) → neon yellow (#FFE500) gradient.
 * SVG gradient IDs are unique per variant to prevent collisions.
 */

interface LogoProps {
  className?: string;
}

/** (a) Full wordmark — bold block letters, S styled as a lightning bolt slash */
export function RushLogoFull({ className = "" }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 54"
      width={200}
      height={54}
      className={`neon-logo-hover ${className}`}
      aria-label="RUSH"
      role="img"
    >
      <defs>
        <linearGradient id="rush-full-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FF6500" />
          <stop offset="100%" stopColor="#FFE500" />
        </linearGradient>
        <linearGradient
          id="rush-full-grad-dark"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#FF8C00" />
          <stop offset="100%" stopColor="#FFE500" />
        </linearGradient>
      </defs>

      {/* R */}
      <path
        d="M8 8 L8 46 L16 46 L16 32 L24 32 L30 46 L39 46 L32 30 C36 28 39 24 39 19 C39 13 34 8 27 8 Z M16 14 L26 14 C29 14 31 16 31 19 C31 22 29 24 26 24 L16 24 Z"
        fill="url(#rush-full-grad)"
      />

      {/* U */}
      <path
        d="M46 8 L46 34 C46 41 51 47 59 47 C67 47 72 41 72 34 L72 8 L64 8 L64 34 C64 37 62 40 59 40 C56 40 54 37 54 34 L54 8 Z"
        fill="url(#rush-full-grad)"
      />

      {/* S — lightning bolt chevron */}
      <path
        d="M115 8 L93 30 L102 30 L80 46 L107 24 L98 24 Z"
        fill="url(#rush-full-grad)"
      />
      {/* S side bars for readability */}
      <path d="M79 8 L116 8 L116 15 L87 15 Z" fill="url(#rush-full-grad)" />
      <path d="M79 39 L116 39 L116 46 L79 46 Z" fill="url(#rush-full-grad)" />

      {/* H */}
      <path
        d="M122 8 L122 46 L130 46 L130 31 L148 31 L148 46 L156 46 L156 8 L148 8 L148 25 L130 25 L130 8 Z"
        fill="url(#rush-full-grad)"
      />

      {/* Speed slash accent under wordmark */}
      <path d="M8 50 L100 50 L104 53 L8 53 Z" fill="#FF6500" opacity="0.6" />
      <path d="M96 50 L192 50 L192 53 L100 53 Z" fill="#FFE500" opacity="0.6" />
    </svg>
  );
}

/** (b) Icon-only mark — bold R as a charging arrow/lightning bolt */
export function RushLogoIcon({ className = "" }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 50 50"
      width={50}
      height={50}
      className={`neon-logo-hover ${className}`}
      aria-label="RUSH icon"
      role="img"
    >
      <defs>
        <linearGradient id="rush-icon-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF6500" />
          <stop offset="100%" stopColor="#FFE500" />
        </linearGradient>
        <linearGradient id="rush-icon-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF6500" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#FFE500" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      {/* Background shield / shattered element */}
      <polygon
        points="25,2 48,12 48,38 25,48 2,38 2,12"
        fill="url(#rush-icon-bg)"
        stroke="url(#rush-icon-grad)"
        strokeWidth="1.5"
        opacity="0.7"
      />

      {/* Shatter crack lines */}
      <line
        x1="25"
        y1="2"
        x2="35"
        y2="20"
        stroke="#FF6500"
        strokeWidth="0.8"
        opacity="0.4"
      />
      <line
        x1="48"
        y1="12"
        x2="32"
        y2="25"
        stroke="#FFE500"
        strokeWidth="0.8"
        opacity="0.4"
      />

      {/* Bold R as charging arrow */}
      {/* Vertical stem */}
      <rect
        x="10"
        y="10"
        width="6"
        height="30"
        rx="1"
        fill="url(#rush-icon-grad)"
      />
      {/* Top bowl */}
      <path
        d="M16 10 L28 10 C33 10 36 13 36 18 C36 23 33 26 28 26 L16 26 Z"
        fill="url(#rush-icon-grad)"
      />
      {/* Inner bowl cutout */}
      <path
        d="M18 13 L27 13 C30 13 32 15 32 18 C32 21 30 23 27 23 L18 23 Z"
        fill="#1a1a1a"
        opacity="0.85"
      />
      {/* Leg — angled like an arrow/lightning bolt */}
      <path
        d="M16 26 L28 26 L40 40 L33 40 L22 29 L16 29 Z"
        fill="url(#rush-icon-grad)"
      />
      {/* Arrow tip accent */}
      <polygon points="38,36 44,44 32,44" fill="#FFE500" opacity="0.9" />
    </svg>
  );
}

/** (c) Full wordmark with tagline — "RUSH" above a rule, "LIVE THE RUSH" below */
export function RushLogoWordmark({ className = "" }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 72"
      width={240}
      height={72}
      className={`neon-logo-hover ${className}`}
      aria-label="RUSH — Live the Rush"
      role="img"
    >
      <defs>
        <linearGradient id="rush-wm-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FF6500" />
          <stop offset="100%" stopColor="#FFE500" />
        </linearGradient>
        <linearGradient id="rush-wm-line" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FF6500" stopOpacity="0" />
          <stop offset="20%" stopColor="#FF6500" />
          <stop offset="80%" stopColor="#FFE500" />
          <stop offset="100%" stopColor="#FFE500" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* R */}
      <path
        d="M10 6 L10 44 L18 44 L18 30 L26 30 L32 44 L41 44 L34 28 C38 26 41 22 41 17 C41 11 36 6 29 6 Z M18 12 L28 12 C31 12 33 14 33 17 C33 20 31 22 28 22 L18 22 Z"
        fill="url(#rush-wm-grad)"
      />

      {/* U */}
      <path
        d="M48 6 L48 32 C48 39 53 45 61 45 C69 45 74 39 74 32 L74 6 L66 6 L66 32 C66 35 64 38 61 38 C58 38 56 35 56 32 L56 6 Z"
        fill="url(#rush-wm-grad)"
      />

      {/* S — lightning bolt */}
      <path
        d="M117 6 L95 28 L104 28 L82 44 L109 22 L100 22 Z"
        fill="url(#rush-wm-grad)"
      />
      <path d="M81 6 L118 6 L118 13 L89 13 Z" fill="url(#rush-wm-grad)" />
      <path d="M81 37 L118 37 L118 44 L81 44 Z" fill="url(#rush-wm-grad)" />

      {/* H */}
      <path
        d="M124 6 L124 44 L132 44 L132 29 L150 29 L150 44 L158 44 L158 6 L150 6 L150 23 L132 23 L132 6 Z"
        fill="url(#rush-wm-grad)"
      />

      {/* Divider line */}
      <rect x="0" y="50" width="240" height="1.5" fill="url(#rush-wm-line)" />

      {/* Tagline: LIVE THE RUSH */}
      <text
        x="120"
        y="66"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="10"
        fontWeight="600"
        letterSpacing="4"
        fill="url(#rush-wm-grad)"
      >
        LIVE THE RUSH
      </text>
    </svg>
  );
}
