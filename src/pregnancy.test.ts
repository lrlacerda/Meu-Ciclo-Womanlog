import { describe, expect, it } from 'vitest';
import { contractionStats, dueFromLmp, fiveOneOne, fmtDuration, gestationalAge, lmpFromDue, newPregnancy, progressOf, trimesterOf } from './pregnancy';

describe('gravidez', () => {
  it('data provável = última menstruação + 280 dias, e o inverso', () => {
    expect(dueFromLmp('2026-01-01')).toBe('2026-10-08');
    expect(lmpFromDue('2026-10-08')).toBe('2026-01-01');
    expect(newPregnancy({ due: '2026-10-08' }).lmp).toBe('2026-01-01');
    expect(newPregnancy({ lmp: '2026-01-01' }).due).toBe('2026-10-08');
  });

  it('idade gestacional em semanas e dias', () => {
    expect(gestationalAge('2026-01-01', '2026-01-01')).toEqual({ weeks: 0, days: 0, totalDays: 0 });
    expect(gestationalAge('2026-01-01', '2026-03-12')).toEqual({ weeks: 10, days: 0, totalDays: 70 });
    expect(gestationalAge('2026-01-01', '2026-03-16')).toEqual({ weeks: 10, days: 4, totalDays: 74 });
    expect(gestationalAge('2026-01-10', '2026-01-01').totalDays).toBe(0); // data antes da DUM não fica negativa
  });

  it('trimestres e progresso', () => {
    expect([0, 13, 14, 27, 28, 40].map(trimesterOf)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(progressOf(140)).toBe(0.5);
    expect(progressOf(400)).toBe(1);
  });
});

describe('contrações', () => {
  const T0 = 1_000_000_000_000;
  // n contrações de `dur` s, começando a cada `every` s, terminando em T0 + 1h
  const make = (n: number, every: number, dur: number) => Array.from({ length: n }, (_, i) => ({ start: T0 + i * every * 1000, end: T0 + (i * every + dur) * 1000 }));

  it('média de duração e de intervalo', () => {
    const s = contractionStats(make(4, 300, 60));
    expect(s.count).toBe(4);
    expect(s.avgDuration).toBe(60);
    expect(s.avgInterval).toBe(300);
    expect(contractionStats([])).toEqual({ count: 0, avgDuration: null, avgInterval: null });
  });

  it('regra 5-1-1 só dispara com contrações frequentes, longas e por 1 hora', () => {
    const now = T0 + 3_500_000;
    expect(fiveOneOne(make(12, 300, 60), now)).toBe(true);
    expect(fiveOneOne(make(12, 600, 60), now)).toBe(false); // a cada 10 min
    expect(fiveOneOne(make(12, 300, 30), now)).toBe(false); // curtas
    expect(fiveOneOne(make(5, 300, 60), now)).toBe(false); // poucas
  });

  it('formata duração', () => {
    expect(fmtDuration(75)).toBe('1:15');
    expect(fmtDuration(9)).toBe('0:09');
  });
});
