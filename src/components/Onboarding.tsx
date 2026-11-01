import { useRef, useState } from 'react';
import { addDays, todayISO, type Settings } from '../cycle';
import { LIMITS, parseImport, type AppData } from '../storage';

interface Props {
  data: AppData;
  onFinish: (settings: Settings, weekStart: 0 | 1, lastPeriodStart: string | null) => void;
  onRestore: (data: AppData) => void;
}

type Step = 'welcome' | 'week' | 'period' | 'cycle' | 'last' | 'done';

function Stepper({ label, hint, value, min, max, onChange }: { label: string; hint: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="ob-stepper">
      <p className="muted">{hint}</p>
      <div className="stepper big">
        <button className="icon-btn" aria-label={`Diminuir ${label}`} onClick={() => onChange(Math.max(min, value - 1))}>
          −
        </button>
        <b>
          {value} <small>dias</small>
        </b>
        <button className="icon-btn" aria-label={`Aumentar ${label}`} onClick={() => onChange(Math.min(max, value + 1))}>
          +
        </button>
      </div>
    </div>
  );
}

export function Onboarding({ data, onFinish, onRestore }: Props) {
  const base = data.profiles[0].settings;
  const [step, setStep] = useState<Step>('welcome');
  const [weekStart, setWeekStart] = useState<0 | 1>(0);
  const [period, setPeriod] = useState(base.periodLength);
  const [cycle, setCycle] = useState(base.cycleLength);
  const [last, setLast] = useState('');
  const [err, setErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const today = todayISO();

  const restore = async (f: File | undefined) => {
    if (!f) return;
    const parsed = parseImport(await f.text());
    if (!parsed) return setErr('Arquivo inválido. Use um backup exportado por este app.');
    onRestore({ ...parsed, ui: { ...parsed.ui, onboarded: true } });
  };

  const order: Step[] = ['welcome', 'week', 'period', 'cycle', 'last', 'done'];
  const next = () => setStep(order[order.indexOf(step) + 1]);
  const back = () => setStep(order[order.indexOf(step) - 1]);

  return (
    <main className="onboarding">
      <div className="ob-body">
        {step === 'welcome' && (
          <>
            <h1>Bem-vinda ao Meu Ciclo!</h1>
            <p className="muted">Um calendário menstrual e de fertilidade, sem anúncios e sem conta. Seus dados ficam só neste aparelho.</p>
            <div className="ob-actions">
              <button className="btn" onClick={next}>
                Começar
              </button>
              <button className="btn ghost" onClick={() => fileRef.current?.click()}>
                Restaurar dados
              </button>
              <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => restore(e.target.files?.[0])} />
            </div>
            {err && <p className="err" role="alert">{err}</p>}
          </>
        )}

        {step === 'week' && (
          <>
            <h2>A semana começa em</h2>
            <div className="chips">
              <button className={`chip ${weekStart === 0 ? 'on' : ''}`} onClick={() => setWeekStart(0)}>
                Domingo
              </button>
              <button className={`chip ${weekStart === 1 ? 'on' : ''}`} onClick={() => setWeekStart(1)}>
                Segunda-feira
              </button>
            </div>
          </>
        )}

        {step === 'period' && (
          <>
            <h2>Duração da menstruação</h2>
            <Stepper label="duração da menstruação" hint="Quantos dias dura, em geral?" value={period} min={LIMITS.periodLength[0]} max={LIMITS.periodLength[1]} onChange={setPeriod} />
          </>
        )}

        {step === 'cycle' && (
          <>
            <h2>Duração do ciclo</h2>
            <Stepper label="duração do ciclo" hint="Do 1º dia de uma menstruação ao 1º dia da próxima. Se não souber, deixe 28." value={cycle} min={LIMITS.cycleLength[0]} max={LIMITS.cycleLength[1]} onChange={setCycle} />
          </>
        )}

        {step === 'last' && (
          <>
            <h2>Quando começou a última menstruação?</h2>
            <p className="muted">Com essa data eu já calculo as previsões. Pode pular e registrar depois.</p>
            <input type="date" value={last} max={today} min={addDays(today, -120)} onChange={(e) => setLast(e.target.value)} aria-label="Início da última menstruação" />
          </>
        )}

        {step === 'done' && (
          <>
            <h2>Tudo pronto!</h2>
            <p className="muted">Você pode mudar essas e outras configurações depois, na aba Ajustes.</p>
            <div className="ob-actions">
              <button className="btn" onClick={() => onFinish({ ...base, periodLength: period, cycleLength: cycle }, weekStart, last || null)}>
                Começar a usar
              </button>
            </div>
          </>
        )}
      </div>

      {step !== 'welcome' && step !== 'done' && (
        <footer className="ob-footer">
          <button className="btn ghost small" onClick={back}>
            Voltar
          </button>
          <button className="btn small" onClick={next}>
            {step === 'last' && !last ? 'Pular' : 'Continuar'}
          </button>
        </footer>
      )}
      {step === 'done' && (
        <footer className="ob-footer">
          <button className="btn ghost small" onClick={back}>
            Voltar
          </button>
        </footer>
      )}
    </main>
  );
}
