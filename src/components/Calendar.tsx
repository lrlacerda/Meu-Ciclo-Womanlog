import { useState } from 'react';
import { MONTHS, MONTHS_SHORT, weekdays } from '../constants';
import { MOON_ICONS, MOON_NAMES, moonMilestone } from '../moon';
import { dayMarks, toISO, type Entries, type FertileWindow, type Prediction } from '../cycle';

interface Props {
  entries: Entries;
  preds: Prediction[];
  windows: FertileWindow[];
  today: string;
  weekStart: 0 | 1;
  moon: boolean;
  simple: boolean;
  onPick: (date: string) => void;
}

type View = 'month' | 'three' | 'year';
interface YM {
  y: number;
  m: number;
}

type Shared = Pick<Props, 'entries' | 'preds' | 'windows' | 'today' | 'weekStart' | 'moon' | 'onPick'>;

function MonthGrid({ y, m, compact, titleAction, ...p }: Shared & YM & { compact?: boolean; titleAction?: () => void }) {
  const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() - p.weekStart + 7) % 7;
  const total = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: total }, (_, i) => toISO(new Date(Date.UTC(y, m, i + 1)))),
  ];
  return (
    <div className={compact ? 'mini' : undefined}>
      {compact && (
        <h3 className="mini-title">
          {titleAction ? (
            <button className="link" onClick={titleAction}>
              {MONTHS[m]} {y}
            </button>
          ) : (
            <>
              {MONTHS[m]} {y}
            </>
          )}
        </h3>
      )}
      <div className="cal-grid" role="grid">
        {!compact && weekdays(p.weekStart).map((w, i) => <div key={i} className="cal-wd">{w}</div>)}
        {cells.map((date, i) => {
          if (!date) return <div key={`b${i}`} />;
          const k = dayMarks(date, p.entries, p.preds, p.windows);
          const e = p.entries[date];
          const hasInfo = !!e && !!(e.symptoms?.length || e.moods?.length || e.notes?.trim() || e.weight || e.temp || e.intimacy || e.pill || e.mucus || e.ovTest || e.pregTest || e.appointment?.trim() || e.sys);
          const cls = [
            'cal-day',
            k.period && 'period',
            k.spotting && 'spotting',
            k.predictedPeriod && 'predicted',
            k.fertile && !k.period && 'fertile',
            k.light && !k.period && 'light',
            k.ovulation && 'ovulation',
            date === p.today && 'today',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button key={date} className={cls} onClick={() => p.onPick(date)} aria-label={date}>
              {Number(date.slice(8))}
              {hasInfo && !compact && <span className="dot" />}
              {p.moon && !compact && moonMilestone(date) !== null && (
                <span className="moon" aria-label={MOON_NAMES[moonMilestone(date)!]}>
                  {MOON_ICONS[moonMilestone(date)!]}
                </span>
              )}
              {k.petals > 0 && !k.period && !compact && (
                <span className={`petals ${k.light ? 'lightp' : ''}`} aria-hidden="true">
                  {Array.from({ length: k.petals }, (_, n) => (
                    <i key={n} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Calendar(props: Props) {
  const [ty, tm] = props.today.split('-').map(Number);
  const [view, setView] = useState<View>('month');
  const [cur, setCur] = useState<YM>({ y: ty, m: tm - 1 });

  const shift = (delta: number) =>
    setCur((v) => {
      const d = new Date(Date.UTC(v.y, v.m + delta, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });
  const step = view === 'year' ? 12 : 1;
  const shared: Shared = props;

  const title = view === 'year' ? String(cur.y) : view === 'three' ? `${MONTHS_SHORT[(cur.m + 11) % 12]} – ${MONTHS_SHORT[(cur.m + 1) % 12]} ${cur.y}` : `${MONTHS[cur.m]} ${cur.y}`;

  const months3 = [-1, 0, 1].map((d) => {
    const x = new Date(Date.UTC(cur.y, cur.m + d, 1));
    return { y: x.getUTCFullYear(), m: x.getUTCMonth() };
  });

  return (
    <section className="card">
      <div className="seg" role="tablist" aria-label="Visão do calendário">
        {([['month', 'Mês'], ['three', '3 meses'], ['year', 'Ano']] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={view === id} className={view === id ? 'on' : ''} onClick={() => setView(id)}>
            {label}
          </button>
        ))}
      </div>

      <header className="cal-head">
        <button className="icon-btn" aria-label="Anterior" onClick={() => shift(-step)}>
          ‹
        </button>
        <h2 className="cal-title">{title}</h2>
        <button className="icon-btn" aria-label="Próximo" onClick={() => shift(step)}>
          ›
        </button>
      </header>

      {view === 'month' && <MonthGrid {...shared} {...cur} />}

      {view === 'three' && (
        <div className="mini-stack">
          {months3.map((x) => (
            <MonthGrid key={`${x.y}-${x.m}`} {...shared} {...x} compact />
          ))}
        </div>
      )}

      {view === 'year' && (
        <div className="year-grid">
          {Array.from({ length: 12 }, (_, m) => (
            <MonthGrid
              key={m}
              {...shared}
              y={cur.y}
              m={m}
              compact
              titleAction={() => {
                setCur({ y: cur.y, m });
                setView('month');
              }}
            />
          ))}
        </div>
      )}

      <ul className="legend">
        <li>
          <i className="sw period" /> Menstruação
        </li>
        <li>
          <i className="sw predicted" /> Prevista
        </li>
        {!props.simple && (
          <>
            <li>
              <i className="sw fertile" /> Fértil (pétalas)
            </li>
            <li>
              <i className="sw light" /> Pétala leve
            </li>
            <li>
              <i className="sw ovulation" /> Ovulação
            </li>
          </>
        )}
      </ul>
    </section>
  );
}
