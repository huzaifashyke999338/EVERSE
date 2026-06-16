// Lightweight inline SVG icon set — no external dependency.
// Each icon inherits color via `currentColor` and sizes via the `size` prop.
const base = (size) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
});

export const Trophy = ({ size = 24, className }) => (
  <svg {...base(size)} className={className}>
    <path d="M6 4h12v3a6 6 0 0 1-12 0V4Z" />
    <path d="M6 6H4a2 2 0 0 0 2 2m12-2h2a2 2 0 0 1-2 2" />
    <path d="M12 13v3m-3 4h6m-5 0 .4-2.5a.6.6 0 0 1 .6-.5h2a.6.6 0 0 1 .6.5L15 20" />
  </svg>
);

export const Chart = ({ size = 24, className }) => (
  <svg {...base(size)} className={className}>
    <path d="M4 19V5m0 14h16" />
    <path d="M8 16v-4m4 4V8m4 8v-6" />
  </svg>
);

export const Card = ({ size = 24, className }) => (
  <svg {...base(size)} className={className}>
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <path d="M3 10h18M6 14h4" />
  </svg>
);

export const Globe = ({ size = 24, className }) => (
  <svg {...base(size)} className={className}>
    <circle cx="12" cy="12" r="8" />
    <path d="M4 12h16M12 4c2.5 2.2 2.5 13.8 0 16M12 4c-2.5 2.2-2.5 13.8 0 16" />
  </svg>
);

export const Bolt = ({ size = 24, className }) => (
  <svg {...base(size)} className={className}>
    <path d="M13 3 5 13h5l-1 8 8-10h-5l1-8Z" />
  </svg>
);

export const Medal = ({ size = 24, className }) => (
  <svg {...base(size)} className={className}>
    <circle cx="12" cy="14" r="5" />
    <path d="M12 12.5 13 16h-2l1-3.5ZM8.5 9 6 3m9.5 6L18 3" />
  </svg>
);

export const ArrowRight = ({ size = 24, className }) => (
  <svg {...base(size)} className={className}>
    <path d="M5 12h14m-6-6 6 6-6 6" />
  </svg>
);

export const Sparkle = ({ size = 24, className }) => (
  <svg {...base(size)} className={className}>
    <path d="M12 3v4m0 10v4m9-9h-4M7 12H3m13.5-4.5-2.8 2.8m-3.4 3.4-2.8 2.8m11.4 0-2.8-2.8m-3.4-3.4L7.1 7.1" />
  </svg>
);

export const Users = ({ size = 24, className }) => (
  <svg {...base(size)} className={className}>
    <circle cx="9" cy="8" r="3" />
    <path d="M3 20a6 6 0 0 1 12 0M16 5.2a3 3 0 0 1 0 5.6M18 20a6 6 0 0 0-3-5.2" />
  </svg>
);
