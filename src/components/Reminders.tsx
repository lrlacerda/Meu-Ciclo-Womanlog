import { useState } from 'react';
import { fmtShort } from '../format';
import { KINDS, newReminder, toICS, type Ctx, type Reminder, type ReminderKind, type Rule } from '../reminders';
import { Confirm } from './Confirm';

export function ruleText(rule: Rule): string {
  switch (rule.type) {
    case 'interval':
      return rule.every === 1 ? `Todo dia, desde ${fmtShort(rule.start)}` : rule.every === 7 ? `Toda semana, desde ${fmtShort(rule.start)}` : `A cada ${rule.every} dias, desde ${fmtShort(rule.start)}`;
    case 'afterPeriod':
      return rule.offset === 0 ? 'No 1º dia de cada menstruação' : `${rule.offset} dias depois do início da menstruação`;
    case 'ovulation':
      return rule.offset === 0 ? 'No dia da ovulação' : rule.offset < 0 ? `${-rule.offset} dia(s) antes da ovulação` : `${rule.offset} dia(s) depois da ovulação`;
  }
}

/** Lembretes de hoje, na tela inicial. */
export function DueReminders({ due, onDone }: { due: Reminder[]; onDone: (r: Reminder) => void }) {
  if (!due.length) return null;
  return (
    <section className="card">
      <h3>Lembretes de hoje</h3>
      <ul className="cycles">
        {due.map((r) => (
          <li key={r.id}>
            <span>{r.time}</span>
            <b>{r.label}</b>
            <button className="btn small" onClick={() => onDone(r)}>
              Feito
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="num">
      <span>{label}</span>
      <div className="stepper">
        <button className="icon-btn" aria-label={`Diminuir ${label}`} onClick={() => onChange(Math.max(min, value - 1))}>
          −
        </button>
        <b>{value}</b>
        <button className="icon-btn" aria-label={`Aumentar ${label}`} onClick={() => onChange(Math.min(max, value + 1))}>
          +
        </button>
      </div>
    </div>
  );
}

function Editor({ r, onChange, onDelete }: { r: Reminder; onChange: (r: Reminder) => void; onDelete: () => void }) {
  const set = (p: Partial<Reminder>) => onChange({ ...r, ...p });
  const rule = r.rule;
  return (
    <div className="rem-edit">
      <label>
        Nome
        <input value={r.label} maxLength={60} onChange={(e) => set({ label: e.target.value })} />
      </label>
      <label>
        Horário
        <input type="time" value={r.time} onChange={(e) => e.target.value && set({ time: e.target.value })} />
      </label>
      {rule.type === 'interval' && (
        <>
          <Stepper label="Repetir a cada (dias)" value={rule.every} min={1} max={90} onChange={(every) => set({ rule: { ...rule, every } })} />
          <label>
            Começa em
            <input type="date" value={rule.start} onChange={(e) => e.target.value && set({ rule: { ...rule, start: e.target.value } })} />
          </label>
        </>
      )}
      {rule.type === 'afterPeriod' && <Stepper label="Dias após o início da menstruação" value={rule.offset} min={0} max={30} onChange={(offset) => set({ rule: { ...rule, offset } })} />}
      {rule.type === 'ovulation' && <Stepper label="Dias em relação à ovulação" value={rule.offset} min={-5} max={5} onChange={(offset) => set({ rule: { ...rule, offset } })} />}
      <Confirm label="Excluir lembrete" confirmLabel="Excluir" onConfirm={onDelete} />
    </div>
  );
}

interface SectionProps {
  reminders: Reminder[];
  today: string;
  ctx: Ctx;
  onChange: (r: Reminder[]) => void;
}

export function RemindersSection({ reminders, today, ctx, onChange }: SectionProps) {
  const [open, setOpen] = useState<string | null>(null);
  const [kind, setKind] = useState<ReminderKind>('pill');
  const [msg, setMsg] = useState('');
  const [perm, setPerm] = useState<string>(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);

  const add = () => {
    const r = newReminder(kind, today);
    onChange([...reminders, r]);
    setOpen(r.id);
  };

  const askPermission = async () => {
    try {
      setPerm(await Notification.requestPermission());
    } catch {
      setMsg('Este navegador não deixou pedir permissão.');
    }
  };

  const exportICS = () => {
    try {
      const blob = new Blob([toICS(reminders, ctx, today)], { type: 'text/calendar' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lembretes-meu-ciclo.ics';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMsg('Arquivo gerado. Abra-o no celular para criar os alarmes no calendário.');
    } catch {
      setMsg('Não consegui gerar o arquivo neste navegador.');
    }
  };

  return (
    <section className="card">
      <h3>Lembretes</h3>
      <p className="muted small">Aparecem na tela inicial no dia certo. As notificações só tocam com o app aberto; para avisos com o app fechado, exporte para o calendário do celular.</p>

      <ul className="rem-list">
        {reminders.map((r) => (
          <li key={r.id}>
            <div className="rem-row">
              <label className="rem-main">
                <input type="checkbox" checked={r.enabled} aria-label={`${r.label} ligado`} onChange={(e) => onChange(reminders.map((x) => (x.id === r.id ? { ...x, enabled: e.target.checked } : x)))} />
                <span>
                  <b>
                    {r.time} · {r.label}
                  </b>
                  <small className="muted">{ruleText(r.rule)}</small>
                </span>
              </label>
              <button className="btn ghost small" onClick={() => setOpen(open === r.id ? null : r.id)}>
                {open === r.id ? 'Fechar' : 'Editar'}
              </button>
            </div>
            {open === r.id && <Editor r={r} onChange={(n) => onChange(reminders.map((x) => (x.id === r.id ? n : x)))} onDelete={() => onChange(reminders.filter((x) => x.id !== r.id))} />}
          </li>
        ))}
      </ul>
      {reminders.length === 0 && <p className="muted small">Nenhum lembrete ainda.</p>}

      <div className="pin-row" style={{ marginTop: '.7rem' }}>
        <select value={kind} onChange={(e) => setKind(e.target.value as ReminderKind)} aria-label="Tipo de lembrete">
          {KINDS.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </select>
        <button className="btn small" onClick={add} disabled={reminders.length >= 30}>
          Adicionar
        </button>
      </div>

      <div className="actions" style={{ marginTop: '.8rem' }}>
        {perm === 'default' && (
          <button className="btn ghost small" onClick={askPermission}>
            Ativar notificações
          </button>
        )}
        <button className="btn ghost small" onClick={exportICS} disabled={!reminders.some((r) => r.enabled)}>
          Exportar para o calendário (.ics)
        </button>
      </div>
      <p className="muted small">
        Notificações: {perm === 'granted' ? 'ativadas' : perm === 'denied' ? 'bloqueadas neste navegador' : perm === 'unsupported' ? 'indisponíveis aqui' : 'ainda não ativadas'}.
      </p>
      {msg && (
        <p className="note" role="status">
          {msg}
        </p>
      )}
    </section>
  );
}
