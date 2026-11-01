import { daysUntil } from '../format';
import { fmtShort, plural } from '../format';
import { gestationalAge, progressOf, trimesterOf, type Pregnancy } from '../pregnancy';

interface Props {
  preg: Pregnancy;
  today: string;
  onOpenToday: () => void;
  onKicks: () => void;
  onContractions: () => void;
}

export function PregnancyHome({ preg, today, onOpenToday, onKicks, onContractions }: Props) {
  const ga = gestationalAge(preg.lmp, today);
  const left = daysUntil(preg.due, today);
  const R = 78;
  const C = 2 * Math.PI * R;
  const tri = trimesterOf(ga.weeks);

  return (
    <>
      <section className="card hero grad preg">
        <svg viewBox="0 0 200 200" className="ring" role="img" aria-label={`Semana ${ga.weeks} e ${ga.days} dias de gestação`}>
          <circle cx="100" cy="100" r={R} className="ring-bg" />
          <circle cx="100" cy="100" r={R} className="ring-fg preg" strokeDasharray={`${C * progressOf(ga.totalDays)} ${C}`} transform="rotate(-90 100 100)" />
          <text x="100" y="92" textAnchor="middle" className="ring-small">
            Semana
          </text>
          <text x="100" y="128" textAnchor="middle" className="ring-big">
            {ga.weeks}
          </text>
        </svg>
        <h2>
          {ga.weeks} {ga.weeks === 1 ? 'semana' : 'semanas'}
          {ga.days ? ` e ${plural(ga.days, 'dia', 'dias')}` : ''}
        </h2>
        <p className="muted">
          {tri}º trimestre ·{' '}
          {left > 0 ? `faltam ${plural(left, 'dia', 'dias')} para a data provável (${fmtShort(preg.due)})` : left === 0 ? 'a data provável é hoje' : `${plural(-left, 'dia', 'dias')} depois da data provável (${fmtShort(preg.due)})`}
        </p>
      </section>

      <div className="actions">
        <button className="btn" onClick={onOpenToday}>
          Registrar hoje
        </button>
      </div>
      <div className="actions">
        <button className="btn ghost" onClick={onKicks}>
          Movimentos do bebê
        </button>
        <button className="btn ghost" onClick={onContractions}>
          Contrações
        </button>
      </div>
      <p className="muted small center">{fmtShort(today)} · As datas são estimativas. Em caso de dúvida ou sinais de alerta, procure sua equipe médica.</p>
    </>
  );
}
