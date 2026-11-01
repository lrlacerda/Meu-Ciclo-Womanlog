import { addDays, diffDays, fertileWindows, getPeriodRuns, predict, type Entries, type FertileWindow, type PeriodRun, type Prediction, type Settings } from './cycle';

export type ReminderKind = 'pill' | 'vitamin' | 'patch' | 'ring' | 'selfexam' | 'ovulation' | 'weight' | 'custom';

export type Rule =
  | { type: 'interval'; every: number; start: string } // a cada N dias, a partir de `start`
  | { type: 'afterPeriod'; offset: number } // N dias depois do início de cada menstruação
  | { type: 'ovulation'; offset: number }; // no dia da ovulação (± N dias)

export interface Reminder {
  id: string;
  kind: ReminderKind;
  label: string;
  time: string; // 'HH:MM'
  rule: Rule;
  enabled: boolean;
  lastDone?: string; // data em que foi marcado como feito
}

export const KINDS: { id: ReminderKind; label: string; time: string }[] = [
  { id: 'pill', label: 'Pílula anticoncepcional', time: '08:00' },
  { id: 'vitamin', label: 'Multivitamínico', time: '09:00' },
  { id: 'patch', label: 'Trocar adesivo', time: '08:00' },
  { id: 'ring', label: 'Anel vaginal', time: '08:00' },
  { id: 'selfexam', label: 'Autoexame das mamas', time: '09:00' },
  { id: 'ovulation', label: 'Ovulação', time: '09:00' },
  { id: 'weight', label: 'Pesagem', time: '07:30' },
  { id: 'custom', label: 'Outro lembrete', time: '09:00' },
];

const kindLabel = (k: ReminderKind) => KINDS.find((x) => x.id === k)!.label;

export function defaultRule(kind: ReminderKind, today: string): Rule {
  switch (kind) {
    case 'pill':
    case 'vitamin':
    case 'custom':
      return { type: 'interval', every: 1, start: today };
    case 'patch':
    case 'weight':
      return { type: 'interval', every: 7, start: today };
    case 'ring':
      return { type: 'interval', every: 21, start: today };
    case 'selfexam':
      return { type: 'afterPeriod', offset: 5 };
    case 'ovulation':
      return { type: 'ovulation', offset: 0 };
  }
}

let seq = 0;
export function newReminder(kind: ReminderKind, today: string): Reminder {
  return {
    id: `r${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    kind,
    label: kindLabel(kind),
    time: KINDS.find((k) => k.id === kind)!.time,
    rule: defaultRule(kind, today),
    enabled: true,
  };
}

/** Dados do ciclo de que as regras "depois da menstruação" e "ovulação" precisam. */
export interface Ctx {
  runs: PeriodRun[];
  preds: Prediction[];
  windows: FertileWindow[];
}

export function buildCtx(entries: Entries, settings: Settings, today: string): Ctx {
  const preds = predict(entries, settings, 3, today);
  return { runs: getPeriodRuns(entries), preds, windows: fertileWindows(entries, settings, preds) };
}

export function matchesDate(r: Reminder, date: string, ctx: Ctx): boolean {
  const rule = r.rule;
  switch (rule.type) {
    case 'interval': {
      const d = diffDays(date, rule.start);
      return d >= 0 && d % Math.max(1, rule.every) === 0;
    }
    case 'afterPeriod':
      return [...ctx.runs.map((x) => x.start), ...ctx.preds.map((x) => x.start)].some((s) => addDays(s, rule.offset) === date);
    case 'ovulation':
      return ctx.windows.some((w) => addDays(w.ovulation, rule.offset) === date);
  }
}

/** Lembretes ligados que caem hoje e ainda não foram marcados como feitos, em ordem de horário. */
export function dueOn(reminders: Reminder[], date: string, ctx: Ctx): Reminder[] {
  return reminders
    .filter((r) => r.enabled && r.lastDone !== date && matchesDate(r, date, ctx))
    .sort((a, b) => a.time.localeCompare(b.time));
}

// ---------- exportar para o calendário do celular (.ics) ----------
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const local = (date: string, time: string, addMin = 0) => {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + addMin;
  const day = addDays(date, Math.floor(total / 1440));
  const mm = ((total % 1440) + 1440) % 1440;
  return `${day.replace(/-/g, '')}T${String(Math.floor(mm / 60)).padStart(2, '0')}${String(mm % 60).padStart(2, '0')}00`;
};

/**
 * Gera um arquivo .ics. Horários "flutuantes" (sem fuso), então tocam na hora local do celular.
 * Regras por intervalo viram eventos que se repetem; as ligadas ao ciclo viram eventos nas próximas datas previstas.
 */
export function toICS(reminders: Reminder[], ctx: Ctx, today: string, now: Date = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meu Ciclo//PT-BR//', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];

  const event = (uid: string, r: Reminder, date: string, rrule?: string) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}@meu-ciclo`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${local(date, r.time)}`,
      `DTEND:${local(date, r.time, 15)}`,
      `SUMMARY:${esc(r.label)}`,
      ...(rrule ? [`RRULE:${rrule}`] : []),
      'BEGIN:VALARM',
      'TRIGGER:PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(r.label)}`,
      'END:VALARM',
      'END:VEVENT',
    );
  };

  for (const r of reminders.filter((x) => x.enabled)) {
    const rule = r.rule;
    if (rule.type === 'interval') {
      event(r.id, r, rule.start, `FREQ=DAILY;INTERVAL=${Math.max(1, rule.every)}`);
    } else {
      const anchors = rule.type === 'afterPeriod' ? ctx.preds.map((p) => p.start) : ctx.preds.map((p) => p.ovulation);
      anchors
        .map((d) => addDays(d, rule.offset))
        .filter((d) => d >= today)
        .forEach((d, i) => event(`${r.id}-${i}`, r, d));
    }
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
