import type { DayEntry, Summary } from '../cycle';
import { Icon } from './Icon';
import { fmtShort, plural } from '../format';

interface Props {
  summary: Summary;
  simple: boolean;
  today: string;
  todayEntry: DayEntry | undefined;
  onOpenToday: () => void;
  onStartPeriod: () => void;
}

export function Home({ summary: s, simple, today, todayEntry, onOpenToday, onStartPeriod }: Props) {
  const R = 78;
  const C = 2 * Math.PI * R;
  const progress = s.cycleDay ? Math.min(1, s.cycleDay / s.cycleLength) : 0;

  let headline = 'Registre sua última menstruação';
  let sub = 'Toque em “Começou hoje” ou marque os dias no calendário para eu calcular as previsões.';
  if (s.menopause) {
    headline = 'Modo menopausa';
    sub = 'As previsões estão desligadas. Você pode continuar registrando sintomas e medidas.';
  } else if (s.hasData && s.daysToNext !== null) {
    if (s.lateDays > 0) {
      headline = `Atrasada ${plural(s.lateDays, 'dia', 'dias')}`;
      sub = `Era esperada em ${fmtShort(s.nextStart!)}. Quando começar, registre o primeiro dia.`;
    } else if (s.daysToNext === 0) {
      headline = 'Menstruação prevista para hoje';
      sub = 'Se já começou, toque em “Começou hoje”.';
    } else {
      headline = `Menstruação em ${plural(s.daysToNext, 'dia', 'dias')}`;
      sub = `Prevista para ${fmtShort(s.nextStart!)}.`;
    }
  }

  return (
    <>
      <section className="card hero grad">
        <svg viewBox="0 0 200 200" className="ring" role="img" aria-label={s.cycleDay ? `Dia ${s.cycleDay} do ciclo` : 'Sem ciclo registrado'}>
          <circle cx="100" cy="100" r={R} className="ring-bg" />
          <circle cx="100" cy="100" r={R} className="ring-fg" strokeDasharray={`${C * progress} ${C}`} transform="rotate(-90 100 100)" />
          <text x="100" y="92" textAnchor="middle" className="ring-small">
            {s.cycleDay ? 'Dia' : '—'}
          </text>
          <text x="100" y="128" textAnchor="middle" className="ring-big">
            {s.cycleDay ?? ''}
          </text>
        </svg>
        <h2>{headline}</h2>
        <p className="muted">{sub}</p>
      </section>

      {s.hasData && !s.menopause && !simple && (
        <section className="card info-row">
          <div>
            <span className="muted">
              <Icon name="flower" size={16} /> Chance de gravidez hoje
            </span>
            <strong className={`fert ${s.fertility.replace(' ', '-')}`}>
              {s.fertility[0].toUpperCase() + s.fertility.slice(1)}
              <span className="petals-inline" aria-label={`${s.petals} de 4 pétalas`}>
                {Array.from({ length: 4 }, (_, n) => (
                  <i key={n} className={n < s.petals ? 'on' : ''} />
                ))}
              </span>
            </strong>
          </div>
          <div>
            <span className="muted">
              <Icon name="drop" size={16} /> Hoje
            </span>
            <strong>{s.inPeriod ? 'Menstruada' : 'Fora da menstruação'}</strong>
          </div>
        </section>
      )}

      <div className="actions">
        <button className="btn" onClick={onOpenToday}>
          Registrar hoje
        </button>
        {!s.inPeriod && (
          <button className="btn ghost" onClick={onStartPeriod}>
            Começou hoje
          </button>
        )}
      </div>

      {todayEntry && (todayEntry.symptoms?.length || todayEntry.moods?.length) ? (
        <section className="card">
          <h3>Registrado hoje</h3>
          <p>{[...(todayEntry.symptoms ?? []), ...(todayEntry.moods ?? [])].join(' · ')}</p>
        </section>
      ) : null}

      <p className="muted small center">
        {fmtShort(today)} · As previsões são estimativas e não substituem orientação médica nem servem como método contraceptivo.
      </p>
    </>
  );
}
