import { useEffect, useState } from 'react';
import { contractionStats, fiveOneOne, fmtDuration, type Pregnancy } from '../pregnancy';
import { Confirm } from './Confirm';
import { Sheet } from './Sheet';

interface Props {
  preg: Pregnancy;
  onChange: (p: Pregnancy) => void;
  onClose: () => void;
}

const clock = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

export function ContractionTimer({ preg, onChange, onClose }: Props) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [, tick] = useState(0);

  useEffect(() => {
    if (startedAt === null) return;
    const id = setInterval(() => tick((n) => n + 1), 500);
    return () => clearInterval(id);
  }, [startedAt]);

  const toggle = () => {
    if (startedAt === null) {
      setStartedAt(Date.now());
      return;
    }
    const end = Date.now();
    if (end - startedAt >= 1000) onChange({ ...preg, contractions: [...preg.contractions, { start: startedAt, end }].slice(-300) });
    setStartedAt(null);
  };

  const sorted = [...preg.contractions].sort((a, b) => b.start - a.start);
  const stats = contractionStats(preg.contractions);
  const alert = fiveOneOne(preg.contractions, Date.now());
  const running = startedAt === null ? 0 : (Date.now() - startedAt) / 1000;

  return (
    <Sheet title="Contrações" onClose={onClose}>
      <div className="counter">
        <b aria-live="off">{fmtDuration(running)}</b>
        <span className="muted">{startedAt === null ? 'toque para começar a contração' : 'contração em andamento'}</span>
      </div>
      <button className={`btn big ${startedAt === null ? '' : 'danger'}`} onClick={toggle}>
        {startedAt === null ? 'Começou a contração' : 'Terminou'}
      </button>

      {alert && (
        <p className="alert" role="alert">
          As contrações das últimas horas estão a cada ~5 minutos e duram cerca de 1 minuto (regra 5-1-1). Ligue para sua equipe médica ou vá à maternidade.
        </p>
      )}

      {stats.count > 0 && (
        <p className="muted small">
          {stats.count} registradas · duração média {fmtDuration(stats.avgDuration ?? 0)}
          {stats.avgInterval !== null ? ` · intervalo médio ${fmtDuration(stats.avgInterval)}` : ''}
        </p>
      )}

      <h3>Últimas contrações</h3>
      {sorted.length === 0 ? (
        <p className="muted small">Nenhuma contração registrada.</p>
      ) : (
        <ul className="cycles">
          {sorted.slice(0, 10).map((c, i) => {
            const prev = sorted[i + 1];
            return (
              <li key={c.start}>
                <span>{clock.format(c.start)}</span>
                <b>{fmtDuration((c.end - c.start) / 1000)}</b>
                <span className="muted">{prev ? `a cada ${fmtDuration((c.start - prev.start) / 1000)}` : 'primeira'}</span>
              </li>
            );
          })}
        </ul>
      )}
      {sorted.length > 0 && <Confirm label="Limpar lista" confirmLabel="Limpar de vez" onConfirm={() => onChange({ ...preg, contractions: [] })} />}
      <p className="muted small">O aviso é só um lembrete baseado na regra 5-1-1 e não substitui a orientação da sua equipe médica.</p>
    </Sheet>
  );
}
