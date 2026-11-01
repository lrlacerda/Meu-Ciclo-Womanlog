import { describe, expect, it } from 'vitest';
import { addDays } from './cycle';
import { moonAge, moonMilestone, moonPhase } from './moon';

describe('fases da lua', () => {
  it('reconhece a lua nova de 6/1/2000 e a lua cheia de 21/1/2000', () => {
    expect(moonPhase('2000-01-06').name).toBe('Lua nova');
    expect(moonPhase('2000-01-21').name).toBe('Lua cheia');
  });

  it('a idade fica sempre entre 0 e 29,53 e se repete a cada mês sinódico', () => {
    for (const d of ['1990-05-05', '2026-11-01', '2040-12-31']) {
      const a = moonAge(d);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThan(29.531);
    }
    // 59 dias = 2 meses sinódicos menos 0,0612 dia: a idade volta 0,0612 dia mais nova
    const SYN = 29.530588853;
    const drift = (((moonAge('2026-11-01') - moonAge(addDays('2026-11-01', 59))) % SYN) + SYN) % SYN;
    expect(drift).toBeCloseTo(2 * SYN - 59, 3);
  });

  it('passa pelas 8 fases em ordem ao longo de um mês', () => {
    const seq: number[] = [];
    for (let i = 0; i < 30; i++) {
      const idx = moonPhase(addDays('2026-11-01', i)).index;
      if (seq[seq.length - 1] !== idx) seq.push(idx);
    }
    expect(new Set(seq).size).toBe(8);
    // cada passo avança uma fase (módulo 8)
    for (let i = 1; i < seq.length; i++) expect((seq[i] - seq[i - 1] + 8) % 8).toBe(1);
  });
});

describe('fases principais no calendário', () => {
  it('marca a lua nova e a lua cheia de referência', () => {
    expect(moonMilestone('2000-01-06')).toBe(0);
    expect(moonMilestone('2000-01-21')).toBe(4);
    expect(moonMilestone('2000-01-08')).toBeNull();
  });

  it('um único dia por fase, em ordem, 4 a 5 por mês', () => {
    const marks: number[] = [];
    for (let i = 0; i < 30; i++) {
      const m = moonMilestone(addDays('2026-11-01', i));
      if (m !== null) marks.push(m);
    }
    expect(marks.length).toBeGreaterThanOrEqual(3);
    expect(marks.length).toBeLessThanOrEqual(5);
    for (let i = 1; i < marks.length; i++) expect((marks[i] - marks[i - 1] + 8) % 8).toBe(2);
  });
});
