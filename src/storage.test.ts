import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, isEmptyEntry } from './cycle';
import { backupJSON, emptyData, newProfile, parseImport, sanitize, updateActive, activeProfile } from './storage';
import { fmtNum, lengthFromCm, lengthToCm, parseNum, tempFromC, tempToC, weightFromKg, weightToKg } from './units';

describe('migração e validação', () => {
  it('migra o formato antigo (um perfil) para v2 e mantém os registros', () => {
    const old = {
      entries: { '2026-01-01': { date: '2026-01-01', flow: 'medium', intimacy: true, weight: 60.5 } },
      settings: { cycleLength: 30, periodLength: 4, lutealLength: 13 },
    };
    const d = sanitize(old)!;
    expect(d.version).toBe(2);
    expect(d.profiles).toHaveLength(1);
    expect(d.ui.onboarded).toBe(true); // quem já usava não vê as boas-vindas
    const p = activeProfile(d);
    expect(p.entries['2026-01-01']).toMatchObject({ flow: 'medium', intimacy: true, weight: 60.5 });
    expect(p.settings).toMatchObject({ cycleLength: 30, periodLength: 4, lutealLength: 13, forecast: 'advanced', menopause: false });
  });

  it('descarta lixo e limita valores', () => {
    const d = sanitize({
      entries: { 'abc': { date: 'abc' }, '2026-02-01': { date: '2026-02-01', flow: 'enorme', weight: -3, mucus: 'creamy', notes: '  ' } },
      settings: { cycleLength: 999, periodLength: 0, forecast: 'x' },
    })!;
    const p = activeProfile(d);
    expect(Object.keys(p.entries)).toEqual(['2026-02-01']);
    expect(p.entries['2026-02-01']).toMatchObject({ flow: undefined, weight: undefined, mucus: 'creamy', notes: undefined });
    expect(p.settings.cycleLength).toBe(45);
    expect(p.settings.periodLength).toBe(2);
    expect(p.settings.forecast).toBe('advanced');
  });

  it('rejeita o que não é objeto e perfis vazios', () => {
    expect(sanitize(null)).toBeNull();
    expect(sanitize('x')).toBeNull();
    expect(sanitize({ profiles: [] })).toBeNull();
    expect(parseImport('não é json')).toBeNull();
  });

  it('garante ids únicos e perfil ativo válido', () => {
    const d = sanitize({ profiles: [{ id: 'a', name: 'Ana' }, { id: 'a', name: 'Bia' }], activeId: 'zzz' })!;
    expect(new Set(d.profiles.map((p) => p.id)).size).toBe(2);
    expect(d.activeId).toBe(d.profiles[0].id);
  });

  it('backup não leva o PIN e é reimportável', () => {
    const d = { ...emptyData(), pinHash: 'a'.repeat(64) };
    const text = backupJSON(d);
    expect(text).not.toContain('pinHash');
    expect(parseImport(text)!.profiles[0].name).toBe('Meu perfil');
  });

  it('updateActive altera só o perfil ativo', () => {
    const d = emptyData();
    const other = newProfile('Outra');
    const two = { ...d, profiles: [...d.profiles, other] };
    const out = updateActive(two, (p) => ({ ...p, name: 'Renomeada' }));
    expect(out.profiles.map((p) => p.name)).toEqual(['Renomeada', 'Outra']);
    expect(out.profiles[0].settings).toEqual(DEFAULT_SETTINGS);
  });
});

describe('unidades', () => {
  it('converte peso, temperatura e medidas nos dois sentidos', () => {
    expect(weightFromKg(60, 'lb')).toBe(132.3);
    expect(weightToKg(weightFromKg(60, 'lb'), 'lb')).toBeCloseTo(60, 0);
    expect(weightFromKg(63.5, 'st')).toBe(10);
    expect(tempFromC(36.5, 'f')).toBe(97.7);
    expect(tempToC(97.7, 'f')).toBeCloseTo(36.5, 1);
    expect(lengthFromCm(170, 'in')).toBe(66.9);
    expect(lengthToCm(66.9, 'in')).toBeCloseTo(170, 0);
  });

  it('lê números com vírgula e recusa inválidos', () => {
    expect(parseNum('61,2')).toBe(61.2);
    expect(parseNum('')).toBeUndefined();
    expect(parseNum('abc')).toBeUndefined();
    expect(parseNum('-5')).toBeUndefined();
    expect(fmtNum(61.2)).toBe('61,2');
  });
});

describe('gravidez, lembretes e lua na validação', () => {
  it('dados antigos ganham os campos novos com valores seguros', () => {
    const d = sanitize({ entries: {}, settings: {} })!;
    expect(activeProfile(d).pregnancy).toBeNull();
    expect(activeProfile(d).reminders).toEqual([]);
    expect(d.ui.moon).toBe(false);
  });

  it('mantém gravidez válida e descarta sessões e contrações inválidas', () => {
    const d = sanitize({
      profiles: [
        {
          id: 'a',
          name: 'Ana',
          pregnancy: {
            lmp: '2026-01-01',
            due: '2026-10-08',
            kicks: [{ id: 'k1', date: '2026-05-01', count: 10, minutes: 30 }, { date: 'x', count: 3 }, { id: 'k3', date: '2026-05-02', count: 0 }],
            contractions: [{ start: 100, end: 160 }, { start: 200, end: 100 }, { start: 'a', end: 1 }],
            ended: { date: '2026-10-05', note: 'Tudo bem' },
          },
        },
      ],
    })!;
    const p = activeProfile(d).pregnancy!;
    expect(p.kicks.map((k) => k.id)).toEqual(['k1']);
    expect(p.contractions).toEqual([{ start: 100, end: 160 }]);
    expect(p.ended).toEqual({ date: '2026-10-05', note: 'Tudo bem' });
  });

  it('gravidez sem datas válidas vira null', () => {
    expect(activeProfile(sanitize({ profiles: [{ id: 'a', pregnancy: { lmp: 'x', due: '2026-10-08' } }] })!).pregnancy).toBeNull();
  });

  it('valida lembretes: tipo, horário e regras', () => {
    const d = sanitize({
      profiles: [
        {
          id: 'a',
          reminders: [
            { id: 'r1', kind: 'pill', label: 'Pílula', time: '08:00', rule: { type: 'interval', every: 1, start: '2026-03-01' }, enabled: true, lastDone: '2026-03-02' },
            { id: 'r2', kind: 'xyz', time: '08:00', rule: { type: 'interval', every: 1, start: '2026-03-01' } },
            { id: 'r3', kind: 'pill', time: '25:99', rule: { type: 'interval', every: 1, start: '2026-03-01' } },
            { id: 'r4', kind: 'selfexam', time: '09:00', rule: { type: 'afterPeriod', offset: 999 }, enabled: false },
            { id: 'r5', kind: 'ring', time: '09:00', rule: { type: 'whatever' } },
          ],
        },
      ],
    })!;
    const r = activeProfile(d).reminders;
    expect(r.map((x) => x.id)).toEqual(['r1', 'r4']);
    expect(r[0]).toMatchObject({ label: 'Pílula', lastDone: '2026-03-02', enabled: true });
    expect(r[1].rule).toEqual({ type: 'afterPeriod', offset: 30 });
    expect(r[1].enabled).toBe(false);
  });
});

describe('medicamentos', () => {
  it('limpa a lista: sem vazios, sem repetidos, com limite de tamanho', () => {
    const d = sanitize({
      entries: {
        '2026-01-01': { date: '2026-01-01', meds: ['  Amoxicilina ', 'Amoxicilina', '', 3, 'x'.repeat(80)] },
        '2026-01-02': { date: '2026-01-02', meds: [] },
        '2026-01-03': { date: '2026-01-03', meds: 'não é lista' },
      },
    })!;
    const e = activeProfile(d).entries;
    expect(e['2026-01-01'].meds).toEqual(['Amoxicilina', 'x'.repeat(40)]);
    expect(e['2026-01-02'].meds).toBeUndefined();
    expect(e['2026-01-03'].meds).toBeUndefined();
  });

  it('um dia só com medicamento não é considerado vazio', () => {
    expect(isEmptyEntry({ date: '2026-01-01', meds: ['Dipirona'] })).toBe(false);
  });
});
