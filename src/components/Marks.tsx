// Marcadores desenhados para este app, usados no calendário e no registro do dia (coloridos, 24x24).
interface P {
  size?: number;
}

const svg = (size: number | undefined, children: React.ReactNode) => (
  <svg viewBox="0 0 24 24" width={size ?? 14} height={size ?? 14} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

/** Relação sexual. */
export const HeartMark = ({ size }: P) => svg(size, <path d="M12 21s-7.5-4.6-7.5-10.4A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7.5 2.6C19.5 16.4 12 21 12 21Z" fill="#e64980" transform="translate(0 -1.5)" />);

/** Medicamento ou pílula. */
export const PillMark = ({ size }: P) =>
  svg(
    size,
    <g transform="rotate(-40 12 12)">
      <rect x="2.5" y="7.5" width="19" height="9" rx="4.5" fill="#fff" stroke="#4c6ef5" strokeWidth="1.8" />
      <path d="M12 7.5h5a4.5 4.5 0 0 1 0 9h-5Z" fill="#4c6ef5" />
    </g>,
  );

/** Corrimento ou escorrimento. */
export const DropMark = ({ size }: P) =>
  svg(
    size,
    <>
      <path d="M12 2.5s6.7 6.8 6.7 11.5a6.7 6.7 0 0 1-13.4 0C5.3 9.3 12 2.5 12 2.5Z" fill="#ef6351" />
      <path d="M9 14.5a3 3 0 0 0 2.4 2.9" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
    </>,
  );

/** Dia fértil (lótus roxo). `level` de 1 a 4 define a intensidade. */
export const LotusMark = ({ size, level = 3 }: P & { level?: number }) =>
  svg(
    size,
    <g fill="#8e5bb5" opacity={0.45 + level * 0.14}>
      <path d="M12 3c2.6 2.4 3.6 5.4 3.6 8.6 0 3-1.5 5.4-3.6 7.4-2.1-2-3.6-4.4-3.6-7.4C8.4 8.4 9.4 5.4 12 3Z" />
      <path d="M3.5 9c3 .3 5.6 1.8 7.4 4.4 1 1.6 1.2 3.2.8 4.8-2.6.3-5-.6-6.8-2.4C3.2 14 2.9 11.8 3.5 9Z" />
      <path d="M20.5 9c-3 .3-5.6 1.8-7.4 4.4-1 1.6-1.2 3.2-.8 4.8 2.6.3 5-.6 6.8-2.4 1.3-1.8 1.6-4 1.4-6.8Z" />
    </g>,
  );

/** Ovulação (margarida). */
export const DaisyMark = ({ size }: P) =>
  svg(
    size,
    <>
      <g fill="#9775fa">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <ellipse key={a} cx="12" cy="5.6" rx="2.1" ry="3.6" transform={`rotate(${a} 12 12)`} />
        ))}
      </g>
      <circle cx="12" cy="12" r="3" fill="#f7b731" />
    </>,
  );
