import { useState, type ReactNode } from 'react';
import { FLOWS, MOODS, MOOD_EMOJI, MUCUS, OV_TESTS, PREG_TESTS, SYMPTOMS, SYMPTOM_EMOJI } from '../constants';
import type { DayEntry } from '../cycle';
import { fmtLong } from '../format';
import { moonPhase } from '../moon';
import { lengthFromCm, lengthLabel, lengthToCm, tempFromC, tempLabel, tempToC, weightFromKg, weightLabel, weightToKg, type Units } from '../units';
import { NumField } from './NumField';

interface Props {
  date: string;
  entry: DayEntry | undefined;
  units: Units;
  moon: boolean;
  simple: boolean;
  onChange: (entry: DayEntry) => void;
  onClose: () => void;
}

const toggle = (list: string[] | undefined, item: string) => {
  const l = list ?? [];
  return l.includes(item) ? l.filter((x) => x !== item) : [...l, item];
};

function Section({ title, count, open, children }: { title: string; count?: number; open?: boolean; children: ReactNode }) {
  return (
    <details className="sec" open={open}>
      <summary>
        {title}
        {count ? <span className="badge">{count}</span> : null}
      </summary>
      {children}
    </details>
  );
}

function Choice<T extends string>({ items, value, onPick, flow }: { items: { id: T; label: string }[]; value: T | undefined; onPick: (v: T | undefined) => void; flow?: boolean }) {
  return (
    <div className="chips">
      {items.map((it) => (
        <button key={it.id} className={`chip ${value === it.id ? (flow ? 'on flow' : 'on') : ''}`} aria-pressed={value === it.id} onClick={() => onPick(value === it.id ? undefined : it.id)}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

function Multi({ items, selected, onToggle, emoji }: { items: string[]; selected: string[] | undefined; onToggle: (s: string) => void; emoji?: Record<string, string> }) {
  return (
    <div className="chips">
      {items.map((s) => (
        <button key={s} className={`chip ${selected?.includes(s) ? 'on' : ''}`} aria-pressed={!!selected?.includes(s)} onClick={() => onToggle(s)}>
          {emoji?.[s] && (
            <span className="em" aria-hidden="true">
              {emoji[s]}
            </span>
          )}
          {s}
        </button>
      ))}
    </div>
  );
}

function Check({ label, on, onChange }: { label: string; on: boolean | undefined; onChange: (v: boolean) => void }) {
  return (
    <button className={`chip ${on ? 'on' : ''}`} aria-pressed={!!on} onClick={() => onChange(!on)}>
      {label}
    </button>
  );
}

export function DayEditor({ date, entry, units, moon, simple, onChange, onClose }: Props) {
  const e: DayEntry = entry ?? { date };
  const [query, setQuery] = useState('');
  const patch = (p: Partial<DayEntry>) => onChange({ ...e, ...p });

  const q = query.trim().toLowerCase();
  // sintomas já marcados que não estão na lista padrão também aparecem
  const allSymptoms = [...SYMPTOMS, ...(e.symptoms ?? []).filter((s) => !SYMPTOMS.includes(s))];
  const shown = q ? allSymptoms.filter((s) => s.toLowerCase().includes(q)) : allSymptoms;

  const sexCount = [e.intimacy, e.condom, e.orgasm, e.masturbation].filter(Boolean).length;
  const bodyCount = [e.weight, e.height, e.waist, e.temp, e.sys, e.dia, e.pulse].filter((v) => v !== undefined).length;
  const testCount = [e.ovTest, e.pregTest].filter(Boolean).length;

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Registro do dia" onClick={(ev) => ev.stopPropagation()}>
        <header className="sheet-head">
          <div>
            <h2>{fmtLong(date)}</h2>
            {moon && (
              <p className="muted small">
                {moonPhase(date).icon} {moonPhase(date).name}
              </p>
            )}
          </div>
          <button className="btn small" onClick={onClose}>
            Pronto
          </button>
        </header>

        <Section title="Menstruação" count={e.flow ? 1 : 0} open>
          <Choice items={FLOWS} value={e.flow} onPick={(flow) => patch({ flow })} flow />
        </Section>

        <Section title="Sintomas" count={e.symptoms?.length} open>
          <input className="search" type="search" placeholder="Procurar sintoma" value={query} onChange={(ev) => setQuery(ev.target.value)} aria-label="Procurar sintoma" />
          {shown.length ? <Multi items={shown} selected={e.symptoms} emoji={SYMPTOM_EMOJI} onToggle={(s) => patch({ symptoms: toggle(e.symptoms, s) })} /> : <p className="muted small">Nenhum sintoma encontrado.</p>}
        </Section>

        <Section title="Humor" count={e.moods?.length}>
          <Multi items={MOODS} selected={e.moods} emoji={MOOD_EMOJI} onToggle={(m) => patch({ moods: toggle(e.moods, m) })} />
        </Section>

        {!simple && <Section title="Muco cervical" count={e.mucus ? 1 : 0}>
          <Choice items={MUCUS} value={e.mucus} onPick={(mucus) => patch({ mucus })} />
        </Section>}

        {!simple && <Section title="Testes" count={testCount}>
          <h4>Teste de ovulação</h4>
          <Choice items={OV_TESTS} value={e.ovTest} onPick={(ovTest) => patch({ ovTest })} />
          <h4>Teste de gravidez</h4>
          <Choice items={PREG_TESTS} value={e.pregTest} onPick={(pregTest) => patch({ pregTest })} />
        </Section>}

        {!simple && <Section title="Sexo" count={sexCount}>
          <div className="chips">
            <Check label="Relação sexual" on={e.intimacy} onChange={(v) => patch({ intimacy: v || undefined })} />
            <Check label="Preservativo" on={e.condom} onChange={(v) => patch({ condom: v || undefined })} />
            <Check label="Orgasmo" on={e.orgasm} onChange={(v) => patch({ orgasm: v || undefined })} />
            <Check label="Masturbação" on={e.masturbation} onChange={(v) => patch({ masturbation: v || undefined })} />
          </div>
        </Section>}

        {!simple && <Section title="Pílula" count={e.pill ? 1 : 0}>
          <div className="chips">
            <Check label="Tomei a pílula" on={e.pill} onChange={(v) => patch({ pill: v || undefined })} />
          </div>
        </Section>}

        <Section title="Medidas" count={bodyCount}>
          <div className="row2">
            <NumField label="Peso" unit={weightLabel(units.weight)} placeholder="0,0" value={e.weight} toView={(v) => weightFromKg(v, units.weight)} fromView={(v) => weightToKg(v, units.weight)} onChange={(weight) => patch({ weight })} />
            <NumField label="Temperatura" unit={tempLabel(units.temp)} placeholder="36,5" value={e.temp} toView={(v) => tempFromC(v, units.temp)} fromView={(v) => tempToC(v, units.temp)} onChange={(temp) => patch({ temp })} />
            <NumField label="Altura" unit={lengthLabel(units.length)} placeholder="0" value={e.height} toView={(v) => lengthFromCm(v, units.length)} fromView={(v) => lengthToCm(v, units.length)} onChange={(height) => patch({ height })} />
            <NumField label="Cintura" unit={lengthLabel(units.length)} placeholder="0" value={e.waist} toView={(v) => lengthFromCm(v, units.length)} fromView={(v) => lengthToCm(v, units.length)} onChange={(waist) => patch({ waist })} />
          </div>
          <h4>Pressão arterial</h4>
          <div className="row3">
            <NumField label="Sistólica" unit="mmHg" integer placeholder="120" value={e.sys} onChange={(sys) => patch({ sys })} />
            <NumField label="Diastólica" unit="mmHg" integer placeholder="80" value={e.dia} onChange={(dia) => patch({ dia })} />
            <NumField label="Pulso" unit="bpm" integer placeholder="70" value={e.pulse} onChange={(pulse) => patch({ pulse })} />
          </div>
        </Section>

        {!simple && <Section title="Consulta médica" count={e.appointment?.trim() ? 1 : 0}>
          <textarea rows={2} value={e.appointment ?? ''} maxLength={500} placeholder="Ex.: ginecologista às 15h" aria-label="Consulta médica" onChange={(ev) => patch({ appointment: ev.target.value })} />
        </Section>}

        <Section title="Notas" count={e.notes?.trim() ? 1 : 0}>
          <textarea rows={3} value={e.notes ?? ''} maxLength={2000} placeholder="Como foi o dia?" aria-label="Notas" onChange={(ev) => patch({ notes: ev.target.value })} />
        </Section>
      </div>
    </div>
  );
}
