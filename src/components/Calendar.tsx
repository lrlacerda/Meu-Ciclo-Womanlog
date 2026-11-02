import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { MONTHS, MONTHS_SHORT, MOOD_EMOJI, SYMPTOM_EMOJI, weekdays3 } from '../constants';
import { cycleDayOn, dayMarks, getPeriodRuns, toISO, type DayEntry, type Entries, type FertileWindow, type Prediction, type Summary } from '../cycle';
import { plural } from '../format';
import { MOON_ICONS, MOON_NAMES, moonMilestone } from '../moon';
import { DaisyMark, DropMark, HeartMark, LotusMark, PillMark } from './Marks';

interface Props {
  entries: Entries;
  preds: Prediction[];
  windows: FertileWindow[];
  today: string;
  weekStart: 0 | 1;
  moon: boolean;
  simple: boolean;
  summary: Summary | null;
  showCycleDay: boolean;
  onPick: (date: string) => void;
}

type View = 'month' | 'scroll' | 'three' | 'year';
interface YM {
  y: number;
  m: number;
}

type Shared = Pick<Props, 'entries' | 'preds' | 'windows' | 'today' | 'weekStart' | 'moon' | 'simple' | 'onPick'> & { starts: string[]; showCycleDay: boolean };

interface Mark {
  label: string;
  node: ReactNode;
}

/** Ícones do que foi registrado no dia, por ordem de importância. */
function entryMarks(e: DayEntry | undefined): Mark[] {
  if (!e) return [];
  const out: Mark[] = [];
  if (e.intimacy) out.push({ label: 'relação sexual', node: <HeartMark size={13} /> });
  if (e.pill || e.meds?.length) out.push({ label: 'medicamento', node: <PillMark size={13} /> });
  if (e.flow === 'spotting' || e.symptoms?.includes('Corrimento')) out.push({ label: 'corrimento', node: <DropMark size={13} /> });
  for (const s of e.symptoms ?? []) {
    if (s !== 'Corrimento' && SYMPTOM_EMOJI[s]) out.push({ label: s, node: <span className="em">{SYMPTOM_EMOJI[s]}</span> });
  }
  for (const m of e.moods ?? []) {
    if (MOOD_EMOJI[m]) out.push({ label: m, node: <span className="em">{MOOD_EMOJI[m]}</span> });
  }
  return out;
}

const MAX_MARKS = 3;
const MAX_MARKS_WITH_FLOWER = 2; // com o ícone de fertilidade no canto, sobra menos espaço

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
      <div className={`cal-grid ${compact ? '' : 'tiles'}`} role="grid">
        {!compact && weekdays3(p.weekStart).map((w) => <div key={w} className="cal-wd">{w}</div>)}
        {cells.map((date, i) => {
          if (!date) return <div key={`b${i}`} />;
          const k = dayMarks(date, p.entries, p.preds, p.windows);
          const e = p.entries[date];
          const marks = compact ? [] : entryMarks(e);
          const hasInfo = !!e && !!(e.symptoms?.length || e.moods?.length || e.notes?.trim() || e.weight || e.temp || e.intimacy || e.pill || e.meds?.length || e.mucus || e.ovTest || e.pregTest || e.appointment?.trim() || e.sys);
          const flow = k.period ? e?.flow : undefined;
          const showFlower = !compact && !k.period && k.petals > 0;
          const maxMarks = showFlower ? MAX_MARKS_WITH_FLOWER : MAX_MARKS;
          const cd = !compact && p.showCycleDay ? cycleDayOn(date, p.starts) : null;
          const milestone = p.moon && !compact ? moonMilestone(date) : null;
          const cls = [
            'cal-day',
            !compact && 'tile',
            k.period && 'period',
            flow && `flow-${flow}`,
            k.spotting && 'spotting',
            k.predictedPeriod && 'predicted',
            k.fertile && !k.period && 'fertile',
            k.light && !k.period && 'light',
            k.ovulation && 'ovulation',
            date === p.today && 'today',
          ]
            .filter(Boolean)
            .join(' ');
          const label = [date, ...marks.map((x) => x.label)].join(', ');
          return (
            <button key={date} className={cls} onClick={() => p.onPick(date)} aria-label={label}>
              {compact ? (
                Number(date.slice(8))
              ) : (
                <>
                  <span className="dn">
                    {Number(date.slice(8))}
                    {cd !== null && <sup>{cd}</sup>}
                  </span>
                  {milestone !== null && (
                    <span className="moon" aria-label={MOON_NAMES[milestone]}>
                      {MOON_ICONS[milestone]}
                    </span>
                  )}
                  <span className="mk">
                    {marks.slice(0, maxMarks).map((x, n) => (
                      <span key={n} className="mk-i" title={x.label}>
                        {x.node}
                      </span>
                    ))}
                    {marks.length > maxMarks && <span className="mk-more">+{marks.length - maxMarks}</span>}
                  </span>
                  {showFlower && (
                    <span className={`petals ${k.light ? 'lightp' : ''}`} aria-hidden="true">
                      {k.ovulation ? <DaisyMark size={13} /> : <LotusMark size={13} level={k.light ? 1 : k.petals} />}
                    </span>
                  )}
                  {hasInfo && marks.length === 0 && <span className="dot" />}
                </>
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

  const starts = useMemo(() => [...getPeriodRuns(props.entries).map((r) => r.start), ...props.preds.map((p) => p.start)].sort(), [props.entries, props.preds]);
  const shared: Shared = { ...props, starts, showCycleDay: props.showCycleDay };

  // na visão de rolagem, começa no mês atual
  useEffect(() => {
    if (view === 'scroll') document.getElementById(`m-${ty}-${tm - 1}`)?.scrollIntoView?.({ block: 'start' });
  }, [view, ty, tm]);

  const shift = (delta: number) =>
    setCur((v) => {
      const d = new Date(Date.UTC(v.y, v.m + delta, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });
  const step = view === 'year' ? 12 : 1;

  const title = view === 'year' ? String(cur.y) : view === 'three' ? `${MONTHS_SHORT[(cur.m + 11) % 12]} – ${MONTHS_SHORT[(cur.m + 1) % 12]} ${cur.y}` : `${MONTHS[cur.m]} ${cur.y}`;

  const around = (offsets: number[]) =>
    offsets.map((d) => {
      const x = new Date(Date.UTC(cur.y, cur.m + d, 1));
      return { y: x.getUTCFullYear(), m: x.getUTCMonth() };
    });
  const months3 = around([-1, 0, 1]);
  const scrollMonths = Array.from({ length: 19 }, (_, i) => {
    const x = new Date(Date.UTC(ty, tm - 1 + i - 12, 1));
    return { y: x.getUTCFullYear(), m: x.getUTCMonth() };
  });

  const s = props.summary;
  const banner =
    s && s.hasData && !s.menopause && s.daysToNext !== null
      ? s.lateDays > 0
        ? `Atrasada ${plural(s.lateDays, 'dia', 'dias')}.`
        : s.daysToNext === 0
          ? 'Menstruação prevista para hoje.'
          : `Faltam ${plural(s.daysToNext, 'dia', 'dias')} para a menstruação.`
      : null;

  return (
    <section className="card cal-card">
      <svg className="cal-deco" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <g fill="currentColor">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <ellipse key={a} cx="100" cy="46" rx="20" ry="46" transform={`rotate(${a} 100 100)`} />
          ))}
          <circle cx="100" cy="100" r="22" />
        </g>
      </svg>
      <div className="seg" role="tablist" aria-label="Visão do calendário">
        {([['month', 'Mês'], ['scroll', 'Rolar'], ['three', '3 meses'], ['year', 'Ano']] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={view === id} className={view === id ? 'on' : ''} onClick={() => setView(id)}>
            {label}
          </button>
        ))}
      </div>

      {view !== 'scroll' && (
        <header className="cal-head">
          <button className="icon-btn" aria-label="Anterior" onClick={() => shift(-step)}>
            ‹
          </button>
          <h2 className="cal-title">{title}</h2>
          <button className="icon-btn" aria-label="Próximo" onClick={() => shift(step)}>
            ›
          </button>
        </header>
      )}

      {view === 'month' && <MonthGrid {...shared} {...cur} />}

      {view === 'scroll' && (
        <div className="scroll-months">
          {scrollMonths.map((x) => (
            <section key={`${x.y}-${x.m}`} id={`m-${x.y}-${x.m}`} className="scroll-month">
              <h3 className="scroll-title">
                {MONTHS[x.m]} {x.y}
              </h3>
              <MonthGrid {...shared} {...x} />
            </section>
          ))}
        </div>
      )}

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

      {banner && (
        <p className="cal-banner">
          {banner}
          {!props.simple && s && s.menopause === false ? ` Chance de gravidez: ${s.fertility}.` : ''}
        </p>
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
              <LotusMark size={15} /> Fértil
            </li>
            <li>
              <DaisyMark size={15} /> Ovulação
            </li>
          </>
        )}
        <li>
          <HeartMark size={15} /> Sexo
        </li>
        <li>
          <PillMark size={15} /> Medicamento
        </li>
        <li>
          <DropMark size={15} /> Corrimento
        </li>
      </ul>
    </section>
  );
}
