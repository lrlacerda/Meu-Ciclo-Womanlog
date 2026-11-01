import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, addDays, type Entries } from './cycle';
import { buildCtx, defaultRule, dueOn, matchesDate, newReminder, toICS, type Reminder } from './reminders';

const run = (start: string) => Array.from({ length: 5 }, (_, i) => [addDays(start, i), { date: addDays(start, i), flow: 'medium' as const }] as const);
const entries: Entries = Object.fromEntries([...run('2026-01-01'), ...run('2026-01-29'), ...run('2026-02-26')]);
const today = '2026-03-10';
const ctx = buildCtx(entries, DEFAULT_SETTINGS, today);

const mk = (over: Partial<Reminder>): Reminder => ({ ...newReminder('pill', today), ...over });

describe('regras de lembrete', () => {
  it('intervalo: diário e a cada 7 dias contados a partir do início', () => {
    const daily = mk({ rule: { type: 'interval', every: 1, start: '2026-03-01' } });
    expect(matchesDate(daily, '2026-03-10', ctx)).toBe(true);
    expect(matchesDate(daily, '2026-02-28', ctx)).toBe(false); // antes do início

    const weekly = mk({ rule: { type: 'interval', every: 7, start: '2026-03-01' } });
    expect(matchesDate(weekly, '2026-03-08', ctx)).toBe(true);
    expect(matchesDate(weekly, '2026-03-09', ctx)).toBe(false);
  });

  it('depois da menstruação: usa início registrado e previsto', () => {
    const exam = mk({ kind: 'selfexam', rule: { type: 'afterPeriod', offset: 5 } });
    expect(matchesDate(exam, '2026-03-03', ctx)).toBe(true); // 26/02 + 5
    expect(matchesDate(exam, '2026-03-31', ctx)).toBe(true); // previsto 26/03 + 5
    expect(matchesDate(exam, '2026-03-04', ctx)).toBe(false);
  });

  it('ovulação: dia previsto e com deslocamento', () => {
    const ov = mk({ kind: 'ovulation', rule: { type: 'ovulation', offset: 0 } });
    expect(matchesDate(ov, '2026-03-12', ctx)).toBe(true);
    expect(matchesDate({ ...ov, rule: { type: 'ovulation', offset: -1 } }, '2026-03-11', ctx)).toBe(true);
    expect(matchesDate(ov, '2026-03-13', ctx)).toBe(false);
  });

  it('regras padrão por tipo', () => {
    expect(defaultRule('pill', today)).toEqual({ type: 'interval', every: 1, start: today });
    expect(defaultRule('ring', today)).toMatchObject({ every: 21 });
    expect(defaultRule('selfexam', today).type).toBe('afterPeriod');
  });
});

describe('lembretes de hoje', () => {
  it('lista só ligados e ainda não feitos, em ordem de horário', () => {
    const a = mk({ id: 'a', time: '21:00', rule: { type: 'interval', every: 1, start: today } });
    const b = mk({ id: 'b', time: '08:00', rule: { type: 'interval', every: 1, start: today } });
    const off = mk({ id: 'c', enabled: false, rule: { type: 'interval', every: 1, start: today } });
    const done = mk({ id: 'd', lastDone: today, rule: { type: 'interval', every: 1, start: today } });
    expect(dueOn([a, b, off, done], today, ctx).map((r) => r.id)).toEqual(['b', 'a']);
    expect(dueOn([{ ...done, lastDone: addDays(today, -1) }], today, ctx)).toHaveLength(1); // feito ontem ainda vale hoje
  });
});

describe('exportar .ics', () => {
  const now = new Date('2026-03-10T12:00:00Z');

  it('lembrete por intervalo vira evento que se repete', () => {
    const r = mk({ id: 'p1', label: 'Tomar a pílula', time: '08:30', rule: { type: 'interval', every: 1, start: '2026-03-10' } });
    const ics = toICS([r], ctx, today, now);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART:20260310T083000');
    expect(ics).toContain('DTEND:20260310T084500');
    expect(ics).toContain('RRULE:FREQ=DAILY;INTERVAL=1');
    expect(ics).toContain('SUMMARY:Tomar a pílula');
    expect(ics).toContain('DTSTAMP:20260310T120000Z');
    expect(ics).toContain('TRIGGER:PT0M');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('ligados ao ciclo viram eventos nas próximas datas previstas', () => {
    const ov = mk({ id: 'o1', kind: 'ovulation', label: 'Ovulação', time: '09:00', rule: { type: 'ovulation', offset: 0 } });
    const ics = toICS([ov], ctx, today, now);
    expect(ics).toContain('DTSTART:20260312T090000'); // 1ª ovulação prevista
    expect(ics).not.toContain('RRULE');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
  });

  it('escapa vírgula, ponto e vírgula e ignora desligados', () => {
    const r = mk({ id: 'x', label: 'Consulta, às 15h; levar exames', rule: { type: 'interval', every: 3, start: '2026-03-10' } });
    const off = mk({ id: 'y', enabled: false });
    const ics = toICS([r, off], ctx, today, now);
    expect(ics).toContain('SUMMARY:Consulta\\, às 15h\\; levar exames');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  });

  it('horário perto da meia-noite não vaza para a data errada', () => {
    const r = mk({ id: 'z', time: '23:55', rule: { type: 'interval', every: 1, start: '2026-03-10' } });
    expect(toICS([r], ctx, today, now)).toContain('DTEND:20260311T001000');
  });
});
