import { useEffect, useState } from 'react';
import { todayISO } from '../cycle';
import { fmtShort } from '../format';
import type { Pregnancy } from '../pregnancy';
import { Sheet } from './Sheet';

interface Props {
  preg: Pregnancy;
  onChange: (p: Pregnancy) => void;
  onClose: () => void;
}

export function KickCounter({ preg, onChange, onClose }: Props) {
  const [count, setCount] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [, tick] = useState(0);

  useEffect(() => {
    if (startedAt === null) return;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  const elapsed = startedAt === null ? 0 : Math.floor((Date.now() - startedAt) / 1000);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  const add = () => {
    if (startedAt === null) setStartedAt(Date.now());
    setCount((n) => n + 1);
  };

  const save = () => {
    if (count < 1) return;
    const kick = { id: `k${Date.now().toString(36)}`, date: todayISO(), count, minutes: Math.max(1, Math.round(elapsed / 60)) };
    onChange({ ...preg, kicks: [...preg.kicks, kick].slice(-200) });
    setCount(0);
    setStartedAt(null);
  };

  const recent = [...preg.kicks].reverse().slice(0, 6);

  return (
    <Sheet title="Movimentos do bebê" onClose={onClose}>
      <p className="muted small">Toque a cada movimento. O tempo começa no primeiro toque.</p>
      <div className="counter">
        <b aria-live="polite">{count}</b>
        <span className="muted">
          movimentos em {mm}:{ss}
        </span>
      </div>
      <button className="btn big" onClick={add}>
        +1 movimento
      </button>
      <div className="actions" style={{ marginTop: '.7rem' }}>
        <button className="btn ghost" onClick={save} disabled={count < 1}>
          Salvar sessão
        </button>
        <button
          className="btn ghost"
          disabled={count < 1}
          onClick={() => {
            setCount(0);
            setStartedAt(null);
          }}
        >
          Zerar
        </button>
      </div>

      <h3>Últimas sessões</h3>
      {recent.length === 0 ? (
        <p className="muted small">Nenhuma sessão salva ainda.</p>
      ) : (
        <ul className="cycles">
          {recent.map((k) => (
            <li key={k.id}>
              <span>{fmtShort(k.date)}</span>
              <b>
                {k.count} em {k.minutes} min
              </b>
              <button className="icon-btn" aria-label="Remover sessão" onClick={() => onChange({ ...preg, kicks: preg.kicks.filter((x) => x.id !== k.id) })}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="muted small">Se notar que o bebê está se mexendo menos que o habitual, procure sua equipe médica.</p>
    </Sheet>
  );
}
