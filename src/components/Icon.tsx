// Ícones de contorno desenhados para este app (24x24, traço arredondado).
const PATHS = {
  home: <path d="M3.5 11 12 3.5 20.5 11M5.5 9.5V20h5v-6h3v6h5V9.5" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3.2" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
      <path d="M8 14h.01M12 14h.01M16 14h.01M8 17.2h.01M12 17.2h.01" />
    </>
  ),
  chart: <path d="M4 4v16h16M8 15l3.5-4 3 2.5L20 7.5M16.5 7.5H20V11" />,
  sliders: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  cog: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 3v2.6M12 18.4V21M3 12h2.6M18.4 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  back: <path d="m15 5-7 7 7 7" />,
  next: <path d="m9 5 7 7-7 7" />,
  bell: <path d="M6 17v-6a6 6 0 1 1 12 0v6l1.5 2h-15L6 17ZM10 21.5a2 2 0 0 0 4 0" />,
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 8-8M16 7l3 3M14 9l2 2" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.4 0 2.1-.9 2.1-2 0-.6-.3-1.1-.6-1.6-.4-.7-.3-1.4.4-1.9.4-.3.9-.4 1.4-.4H17a4 4 0 0 0 4-4c0-4.4-4-8.1-9-8.1Z" />
      <path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01" />
    </>
  ),
  ruler: (
    <>
      <rect x="2.5" y="8" width="19" height="8.5" rx="2" />
      <path d="M7 8v3M11 8v4.5M15 8v3M19 8v2" />
    </>
  ),
  week: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3.2" />
      <path d="M8 3v4M16 3v4M3.5 10h17M9 10v10.5" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </>
  ),
  moon: <path d="M20 14.6A8 8 0 0 1 9.4 4 8 8 0 1 0 20 14.6Z" />,
  heart: <path d="M12 20.5s-7.5-4.6-7.5-10.4A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.5c0 5.8-7.5 10.4-7.5 10.4Z" />,
  shield: <path d="M12 3 19 6v5.2c0 4.8-3 8.3-7 9.8-4-1.5-7-5-7-9.8V6l7-3ZM9 12l2.2 2.2L15.5 10" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21c0-4 3.4-6 7.5-6s7.5 2 7.5 6" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-5.5 6.5-5.5s6.5 1.9 6.5 5.5M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.8c2 .6 3.5 2.2 3.5 5.2" />
    </>
  ),
  baby: (
    <>
      <circle cx="12" cy="7" r="3.2" />
      <path d="M8.5 20.5c-1-5 .2-8 3.5-8s4.5 3 3.5 8M7 14c-1.8.8-2.7 2.4-2 4" />
    </>
  ),
  play: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m10 8.6 5 3.4-5 3.4Z" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  pause: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 9v6M14 9v6" />
    </>
  ),
  ring: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5" strokeWidth="3" />
    </>
  ),
  cloud: <path d="M7.5 18.5a4.2 4.2 0 0 1-.6-8.3A6 6 0 0 1 18.4 9.8a4.4 4.4 0 0 1-.9 8.7ZM12 11v6m0 0-2-2m2 2 2-2" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.6v.01" />
    </>
  ),
  doc: <path d="M7 3h7l5 5v13H7ZM14 3v5h5M10 13h6M10 17h6" />,
  drop: <path d="M12 3s6.5 6.6 6.5 11.2a6.5 6.5 0 0 1-13 0C5.5 9.6 12 3 12 3Z" />,
  flower: (
    <>
      <circle cx="12.00" cy="6.60" r="3" />
      <circle cx="16.68" cy="9.30" r="3" />
      <circle cx="16.68" cy="14.70" r="3" />
      <circle cx="12.00" cy="17.40" r="3" />
      <circle cx="7.32" cy="14.70" r="3" />
      <circle cx="7.32" cy="9.30" r="3" />
      <circle cx="12" cy="12" r="1.6" />
    </>
  ),
  pill: (
    <>
      <rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-35 12 12)" />
      <path d="m9 9.6 5.4 4.8" />
    </>
  ),
  smile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.5c.9 1.2 2 1.8 3.5 1.8s2.6-.6 3.5-1.8M9 9.5h.01M15 9.5h.01" />
    </>
  ),
  flask: <path d="M9.5 3h5M10.5 3v6.2L5.2 18a2 2 0 0 0 1.7 3h10.2a2 2 0 0 0 1.7-3l-5.3-8.8V3M8.5 15h7" />,
  edit: <path d="M4 20h4L19.5 8.5l-4-4L4 16v4ZM13.5 6.5l4 4" />,
  pulse: <path d="M3 12h4l2-6 4 12 2-6h6" />,
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
