import { useState, type ReactNode } from 'react';
import { FLOWS, MOODS, MOOD_EMOJI, MUCUS, OV_TESTS, PREG_TESTS, SYMPTOMS, SYMPTOM_EMOJI } from '../constants';
import type { DayEntry, Flow } from '../cycle';
import { fmtLong } from '../format';
import { moonPhase } from '../moon';
import { lengthFromCm, lengthLabel, lengthToCm, tempFromC, tempLabel, tempToC, weightFromKg, weightLabel, weightToKg, type Units } from '../units';
import { Icon, type IconName } from './Icon';
import { DropMark, HeartMark, PillMark } from './Marks';
import { NumField } from './NumField';

interface Props {
  date: string;
  entry: DayEntry | undefined;
  units: Units;
  moon: boolean;
  simple: boolean;
  knownMeds: string[];
  onChange: (entry: DayEntry) => void;
  onClose: () => void;
}

const toggle = (list: string[] | undefined, item: string) => {
  const l = list ?? [];
  return l.includes(item) ? l.filter((x) => x !== item) : [...l, item];
};

function Section({ title, icon, tint, count, open, children }: { title: string; icon: IconName; tint: string; count?: number; open?: boolean; children: ReactNode }) {
  return (
    <details className="sec" open={open}>
      <summary>
        <span className={`mi sm ${tint}`}>
          <Icon name={icon} size={18} />
        </span>
        {title}
        {count ? <span className="badge">{count}</span> : null}
      </summary>
      {children}
    </details>
  );
}

const adorn = (node: ReactNode) => (
  <span className="em" aria-hidden="true">
    {node}
  </span>
);

const FLOW_DROPS: Record<Flow, number> = { spotting: 1, light: 1, medium: 2, heavy: 3 };

function Choice<T extends string>({ items, value, onPick, flow, icon }: { items: { id: T; label: string }[]; value: T | undefined; onPick: (v: T | undefined) => void; flow?: boolean; icon?: (id: T) => ReactNode }) {
  return (
    <div className="chips">
      {items.map((it) => (
        <button key={it.id} className={`chip ${value === it.id ? (flow ? 'on flow' : 'on') : ''}`} aria-pressed={value === it.id} onClick={() => onPick(value === it.id ? undefined : it.id)}>
          {icon && adorn(icon(it.id))}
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
          {emoji?.[s] && adorn(emoji[s])}
          {s}
        </button>
      ))}
    </div>
  );
}

function Check({ label, on, icon, onChange }: { label: string; on: boolean | undefined; icon?: ReactNode; onChange: (v: boolean) => void }) {
  return (
    <button className={`chip ${on ? 'on' : ''}`} aria-pressed={!!on} onClick={() => onChange(!on)}>
      {icon && adorn(icon)}
      {label}
    </button>
  );
}

export function DayEditor({ date, entry, units, moon, simple, knownMeds, onChange, onClose }: Props) {
  const e: DayEntry = entry ?? { date };
  const [query, setQuery] = useState('');
  const [medText, setMedText] = useState('');
  const patch = (p: Partial<DayEntry>) => onChange({ ...e, ...p });

  const q = query.trim().toLowerCase();
  // sintomas já marcados que não estão na lista padrão também aparecem
  const allSymptoms = [...SYMPTOMS, ...(e.symptoms ?? []).filter((s) => !SYMPTOMS.includes(s))];
  const shown = q ? allSymptoms.filter((s) => s.toLowerCase().includes(q)) : allSymptoms;

  const meds = [...new Set([...(e.meds ?? []), ...knownMeds])];
  const addMed = () => {
    const name = medText.trim().slice(0, 40);
    if (!name) return;
    if (!e.meds?.includes(name)) patch({ meds: [...(e.meds ?? []), name] });
    setMedText('');
  };

  const sexCount = [e.intimacy, e.condom, e.orgasm, e.masturbation].filter(Boolean).length;
  const bodyCount = [e.weight, e.height, e.waist, e.temp, e.sys, e.dia, e.pulse].filter((v) => v !== undefined).length;
  const testCount = [e.ovTest, e.pregTest].filter(Boolean).length;
  const medCount = (e.pill ? 1 : 0) + (e.meds?.length ?? 0);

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

        <Section title="Menstruação" icon="drop" tint="t-magenta" count={e.flow ? 1 : 0} open>
          <Choice
            items={FLOWS}
            value={e.flow}
            onPick={(flow) => patch({ flow })}
            flow
            icon={(id) => (
              <>
                {Array.from({ length: FLOW_DROPS[id] }, (_, n) => (
                  <DropMark key={n} size={12} />
                ))}
              </>
            )}
          />
        </Section>

        <Section title="Sintomas" icon="pulse" tint="t-orange" count={e.symptoms?.length} open>
          <input className="search" type="search" placeholder="Procurar sintoma" value={query} onChange={(ev) => setQuery(ev.target.value)} aria-label="Procurar sintoma" />
          {shown.length ? <Multi items={shown} selected={e.symptoms} emoji={SYMPTOM_EMOJI} onToggle={(s) => patch({ symptoms: toggle(e.symptoms, s) })} /> : <p className="muted small">Nenhum sintoma encontrado.</p>}
        </Section>

        <Section title="Humor" icon="smile" tint="t-yellow" count={e.moods?.length}>
          <Multi items={MOODS} selected={e.moods} emoji={MOOD_EMOJI} onToggle={(m) => patch({ moods: toggle(e.moods, m) })} />
        </Section>

        {!simple && (
          <Section title="Muco cervical" icon="drop" tint="t-blue" count={e.mucus ? 1 : 0}>
            <Choice items={MUCUS} value={e.mucus} onPick={(mucus) => patch({ mucus })} />
          </Section>
        )}

        {!simple && (
          <Section title="Testes" icon="flask" tint="t-purple" count={testCount}>
            <h4>Teste de ovulação</h4>
            <Choice items={OV_TESTS} value={e.ovTest} onPick={(ovTest) => patch({ ovTest })} />
            <h4>Teste de gravidez</h4>
            <Choice items={PREG_TESTS} value={e.pregTest} onPick={(pregTest) => patch({ pregTest })} />
          </Section>
        )}

        {!simple && (
          <Section title="Sexo" icon="heart" tint="t-pink" count={sexCount}>
            <div className="chips">
              <Check label="Relação sexual" icon={<HeartMark size={14} />} on={e.intimacy} onChange={(v) => patch({ intimacy: v || undefined })} />
              <Check label="Preservativo" icon="🛡️" on={e.condom} onChange={(v) => patch({ condom: v || undefined })} />
              <Check label="Orgasmo" icon="✨" on={e.orgasm} onChange={(v) => patch({ orgasm: v || undefined })} />
              <Check label="Masturbação" icon="🌸" on={e.masturbation} onChange={(v) => patch({ masturbation: v || undefined })} />
            </div>
          </Section>
        )}

        {!simple && (
          <Section title="Medicamentos" icon="pill" tint="t-teal" count={medCount}>
            <div className="chips">
              <Check label="Tomei a pílula" icon={<PillMark size={14} />} on={e.pill} onChange={(v) => patch({ pill: v || undefined })} />
              {meds.map((m) => (
                <button key={m} className={`chip ${e.meds?.includes(m) ? 'on' : ''}`} aria-pressed={!!e.meds?.includes(m)} onClick={() => patch({ meds: toggle(e.meds, m).length ? toggle(e.meds, m) : undefined })}>
                  {adorn(<PillMark size={14} />)}
                  {m}
                </button>
              ))}
            </div>
            <div className="pin-row" style={{ marginTop: '.6rem' }}>
              <input
                placeholder="Adicionar medicamento"
                aria-label="Adicionar medicamento"
                value={medText}
                maxLength={40}
                onChange={(ev) => setMedText(ev.target.value)}
                onKeyDown={(ev) => ev.key === 'Enter' && addMed()}
              />
              <button className="btn small" onClick={addMed} disabled={!medText.trim()}>
                Adicionar
              </button>
            </div>
          </Section>
        )}

        <Section title="Medidas" icon="ruler" tint="t-green" count={bodyCount}>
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

        {!simple && (
          <Section title="Consulta médica" icon="doc" tint="t-teal" count={e.appointment?.trim() ? 1 : 0}>
            <textarea rows={2} value={e.appointment ?? ''} maxLength={500} placeholder="Ex.: ginecologista às 15h" aria-label="Consulta médica" onChange={(ev) => patch({ appointment: ev.target.value })} />
          </Section>
        )}

        <Section title="Notas" icon="edit" tint="t-purple" count={e.notes?.trim() ? 1 : 0}>
          <textarea rows={3} value={e.notes ?? ''} maxLength={2000} placeholder="Como foi o dia?" aria-label="Notas" onChange={(ev) => patch({ notes: ev.target.value })} />
        </Section>
      </div>
    </div>
  );
}
