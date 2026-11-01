import { useState } from 'react';
import { todayISO, type PeriodRun } from '../cycle';
import { fmtShort } from '../format';
import { Confirm } from './Confirm';
import { Sheet } from './Sheet';

interface Props {
  run: PeriodRun | null; // null = adicionar uma nova menstruação
  defaultLength: number;
  onSave: (start: string, length: number) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function CycleEditor({ run, defaultLength, onSave, onDelete, onClose }: Props) {
  const today = todayISO();
  const [start, setStart] = useState(run?.start ?? today);
  const [length, setLength] = useState(run?.length ?? defaultLength);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(start) && start <= today;

  return (
    <Sheet title={run ? 'Editar menstruação' : 'Adicionar menstruação'} onClose={onClose}>
      {run && (
        <p className="muted small">
          Registrada: {fmtShort(run.start)} a {fmtShort(run.end)} ({run.length} {run.length === 1 ? 'dia' : 'dias'})
        </p>
      )}
      <label>
        Primeiro dia
        <input type="date" value={start} max={today} onChange={(e) => setStart(e.target.value)} />
      </label>
      <div className="num">
        <span>Dias de fluxo</span>
        <div className="stepper">
          <button className="icon-btn" aria-label="Diminuir dias de fluxo" onClick={() => setLength((n) => Math.max(1, n - 1))}>
            −
          </button>
          <b>{length}</b>
          <button className="icon-btn" aria-label="Aumentar dias de fluxo" onClick={() => setLength((n) => Math.min(14, n + 1))}>
            +
          </button>
        </div>
      </div>
      {!valid && <p className="err">Escolha uma data até hoje.</p>}
      <div className="actions" style={{ marginTop: '.8rem' }}>
        <button className="btn" disabled={!valid} onClick={() => onSave(start, length)}>
          Salvar
        </button>
        {run && <Confirm label="Excluir" confirmLabel="Excluir de vez" onConfirm={onDelete} />}
      </div>
      {run && <p className="muted small">Excluir remove só o fluxo. Sintomas e notas desses dias continuam.</p>}
    </Sheet>
  );
}
