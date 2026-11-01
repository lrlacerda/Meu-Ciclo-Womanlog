import type { Mode } from '../modes';
import { Icon, type IconName } from './Icon';

const MODES: { id: Mode; title: string; desc: string; icon: IconName }[] = [
  { id: 'padrao', title: 'Modo padrão', desc: 'Acompanhe menstruação, ovulação e fertilidade.', icon: 'play' },
  { id: 'simples', title: 'Modo simples', desc: 'Só o essencial para acompanhar a menstruação.', icon: 'target' },
  { id: 'gravidez', title: 'Modo gravidez', desc: 'Semanas, contrações e movimentos do bebê.', icon: 'baby' },
  { id: 'menopausa', title: 'Modo menopausa', desc: 'Sem previsões do ciclo, para quem está há 12 meses sem menstruar.', icon: 'pause' },
];

export function ModeCards({ mode, onPick }: { mode: Mode; onPick: (m: Mode) => void }) {
  return (
    <div className="modes" role="group" aria-label="Modo do aplicativo">
      {MODES.map((m) => (
        <button key={m.id} className={`mode m-${m.id}`} aria-pressed={mode === m.id} onClick={() => onPick(m.id)}>
          <span className="mode-ic">
            <Icon name={m.icon} size={28} />
          </span>
          <span className="mode-tx">
            <b>{m.title}</b>
            <small>{m.desc}</small>
          </span>
          {mode === m.id && (
            <span className="mode-ck" aria-label="Modo ativo">
              <Icon name="check" size={18} />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
