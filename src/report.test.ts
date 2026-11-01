import { describe, expect, it } from 'vitest';
import { addDays, type Entries } from './cycle';
import { buildReport, reportText } from './report';
import { DEFAULT_UNITS } from './units';

const e = (date: string, extra: object = {}) => [date, { date, ...extra }] as const;
const run = (start: string) => Array.from({ length: 5 }, (_, i) => e(addDays(start, i), { flow: 'medium' }));

const entries: Entries = Object.fromEntries([
  ...run('2025-01-01'), // fora da janela de 12 meses
  ...run('2025-11-01'),
  ...run('2025-11-29'),
  ...run('2025-12-27'),
  e('2025-12-30', { symptoms: ['Cólica', 'Fadiga'], weight: 60, sys: 120, dia: 80 }),
  e('2026-01-10', { symptoms: ['Cólica'], weight: 62, sys: 110, dia: 70, appointment: 'Ginecologista' }),
]);

describe('relatório para o médico', () => {
  const r = buildReport(entries, '2026-01-20');

  it('considera só os 12 meses até a data', () => {
    expect(r.from).toBe('2025-01-21');
    expect(r.cycles.map((c) => c.start)).toEqual(['2025-11-01', '2025-11-29', '2025-12-27']);
  });

  it('calcula médias, sintomas, peso, pressão e consultas', () => {
    expect(r.avgCycle).toBe(28);
    expect(r.avgPeriod).toBe(5);
    expect(r.topSymptoms[0]).toEqual(['Cólica', 2]);
    expect(r.weight).toEqual({ first: 60, last: 62, min: 60, max: 62 });
    expect(r.bp).toEqual({ sys: 115, dia: 75, n: 2 });
    expect(r.appointments).toEqual([{ date: '2026-01-10', text: 'Ginecologista' }]);
  });

  it('gera texto com datas no formato brasileiro', () => {
    const t = reportText(r, 'Ana', DEFAULT_UNITS);
    expect(t).toContain('Relatório de ciclo – Ana');
    expect(t).toContain('- 01/11/2025 (ciclo de 28 dias), 5 dias de fluxo');
    expect(t).toContain('Peso: de 60 kg a 62 kg');
    expect(t).toContain('Pressão arterial média: 115/75 mmHg');
  });

  it('funciona sem nenhum dado', () => {
    const empty = buildReport({}, '2026-01-20');
    expect(empty.cycles).toEqual([]);
    expect(reportText(empty, 'Ana', DEFAULT_UNITS)).toContain('nenhuma registrada');
  });
});
