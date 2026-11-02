import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  addDays,
  cycleDayOn,
  cycleList,
  removeRun,
  setRun,
  cycleStats,
  dayMarks,
  diffDays,
  fertilityOn,
  fertileWindows,
  forecastParams,
  getPeriodRuns,
  isEmptyEntry,
  petalsOn,
  predict,
  summarize,
  type Entries,
  type Flow,
  type Settings,
} from './cycle';

const mk = (dates: string[], flow: Flow = 'medium'): Entries =>
  Object.fromEntries(dates.map((date) => [date, { date, flow }]));

const range = (start: string, n: number) => Array.from({ length: n }, (_, i) => addDays(start, i));

/** Menstruações de 5 dias começando nas datas dadas. */
const periods = (starts: string[], days = 5): Entries => mk(starts.flatMap((s) => range(s, days)));

// três menstruações de 5 dias, ciclos de 28 dias
const base: Entries = periods(['2026-01-01', '2026-01-29', '2026-02-26']);

const adv = (over: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...over });

describe('datas', () => {
  it('atravessa mês e ano sem erro', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffDays('2026-03-01', '2026-02-01')).toBe(28);
  });
});

describe('menstruações', () => {
  it('agrupa dias seguidos em uma menstruação', () => {
    const runs = getPeriodRuns(base);
    expect(runs.map((r) => r.start)).toEqual(['2026-01-01', '2026-01-29', '2026-02-26']);
    expect(runs.every((r) => r.length === 5)).toBe(true);
  });

  it('junta lacuna de 1 dia sem registro', () => {
    const runs = getPeriodRuns(mk(['2026-01-01', '2026-01-02', '2026-01-04']));
    expect(runs).toHaveLength(1);
    expect(runs[0].length).toBe(4);
  });

  it('escorrimento (spotting) não inicia menstruação', () => {
    expect(getPeriodRuns(mk(['2026-01-01'], 'spotting'))).toHaveLength(0);
  });

  it('lista de ciclos, do mais recente ao mais antigo', () => {
    const list = cycleList(getPeriodRuns(base));
    expect(list.map((c) => c.start)).toEqual(['2026-02-26', '2026-01-29', '2026-01-01']);
    expect(list.map((c) => c.length)).toEqual([null, 28, 28]);
  });
});

describe('estatísticas', () => {
  it('calcula média de ciclo e de menstruação', () => {
    const st = cycleStats(getPeriodRuns(base));
    expect(st.lengths).toEqual([28, 28]);
    expect(st.avgCycle).toBe(28);
    expect(st.avgPeriod).toBe(5);
    expect(st.regular).toBeNull(); // menos de 3 ciclos
  });

  it('menstruação em andamento não puxa a média de duração para baixo', () => {
    const e: Entries = { ...base, ...mk(['2026-03-26']) }; // só o 1º dia registrado até agora
    const runs = getPeriodRuns(e);
    expect(cycleStats(runs).avgPeriod).toBe(4);
    expect(cycleStats(runs, '2026-03-26').avgPeriod).toBe(5);
    expect(cycleStats(runs, '2026-04-20').avgPeriod).toBe(4);
  });

  it('ignora ciclos absurdos (>90 dias) na média', () => {
    const e = periods(['2026-01-01', '2026-06-01', '2026-06-29'], 3);
    expect(cycleStats(getPeriodRuns(e)).lengths).toEqual([28]);
  });
});

describe('previsão', () => {
  it('prevê próxima menstruação, ovulação e janela fértil', () => {
    const [p1] = predict(base, DEFAULT_SETTINGS);
    expect(p1.start).toBe('2026-03-26');
    expect(p1.periodEnd).toBe('2026-03-30');
    expect(p1.ovulation).toBe('2026-03-12');
    expect(p1.fertileStart).toBe('2026-03-07');
    expect(p1.fertileEnd).toBe('2026-03-13');
  });

  it('sem dados não há previsão', () => {
    expect(predict({}, DEFAULT_SETTINGS)).toEqual([]);
  });

  it('modo menopausa desliga previsões e fertilidade', () => {
    const s = adv({ menopause: true });
    expect(predict(base, s)).toEqual([]);
    expect(summarize(base, s, '2026-03-10').nextStart).toBeNull();
    expect(summarize(base, s, '2026-03-10').fertility).toBe('baixa');
  });

  describe('modo padrão x avançado', () => {
    // ciclos de 30, 30 e 30 dias: média 30
    const e = periods(['2026-01-01', '2026-01-31', '2026-03-02', '2026-04-01']);
    const today = '2026-04-10';
    const runs = getPeriodRuns(e);

    it('padrão usa sempre a duração constante dos ajustes', () => {
      const f = forecastParams(runs, adv({ forecast: 'standard', cycleLength: 27 }), today);
      expect(f.cycleLength).toBe(27);
      expect(f.source).toBe('constant');
    });

    it('avançado usa a média dos últimos 12 meses (precisa de 3 ciclos)', () => {
      const f = forecastParams(runs, adv(), today);
      expect(f.cycleLength).toBe(30);
      expect(f.source).toBe('history');
      expect(predict(e, adv(), 1, today)[0].start).toBe('2026-05-01');
    });

    it('avançado com menos de 3 ciclos volta ao valor constante', () => {
      const f = forecastParams(getPeriodRuns(periods(['2026-01-01', '2026-01-31', '2026-03-02'])), adv({ cycleLength: 26 }), today);
      expect(f.cycleLength).toBe(26);
      expect(f.source).toBe('constant');
    });

    it('ignora ciclos anormalmente longos quando ativado', () => {
      // 30, 30, 70, 30
      const long = periods(['2026-01-01', '2026-01-31', '2026-03-02', '2026-05-11', '2026-06-10']);
      const r = getPeriodRuns(long);
      expect(forecastParams(r, adv({ ignoreLong: true, ignoreLongDays: 60 }), '2026-06-20').cycleLength).toBe(30);
      expect(forecastParams(r, adv({ ignoreLong: false }), '2026-06-20').cycleLength).toBe(40); // (30+30+70+30)/4
    });

    it('variação entre ciclos gera dias extras de fertilidade (pétalas leves)', () => {
      // 26, 30, 28, 32 -> spread = floor((32-26)/2) = 3
      const var_ = periods(['2026-01-01', '2026-01-27', '2026-02-26', '2026-03-26', '2026-04-27']);
      const f = forecastParams(getPeriodRuns(var_), adv(), '2026-05-01');
      expect(f.spread).toBe(3);
    });
  });
});

describe('fertilidade em pétalas', () => {
  const preds = predict(base, DEFAULT_SETTINGS);
  const w = fertileWindows(base, DEFAULT_SETTINGS, preds);

  it('pico no dia anterior e no dia da ovulação', () => {
    expect(petalsOn('2026-03-12', w).level).toBe(4);
    expect(petalsOn('2026-03-11', w).level).toBe(4);
    expect(petalsOn('2026-03-10', w).level).toBe(3);
    expect(petalsOn('2026-03-13', w).level).toBe(2);
    expect(petalsOn('2026-03-07', w).level).toBe(1);
    expect(petalsOn('2026-03-06', w).level).toBe(0);
  });

  it('rótulos de fertilidade', () => {
    expect(fertilityOn('2026-03-12', w)).toBe('muito alta');
    expect(fertilityOn('2026-03-08', w)).toBe('alta');
    expect(fertilityOn('2026-03-20', w)).toBe('baixa');
  });

  it('pétalas leves aparecem fora da janela padrão quando há variação', () => {
    const w2 = [{ ovulation: '2026-03-12', fertileStart: '2026-03-07', fertileEnd: '2026-03-13', spread: 2, estimated: true }];
    expect(petalsOn('2026-03-05', w2)).toEqual({ level: 1, light: true });
    expect(petalsOn('2026-03-15', w2)).toEqual({ level: 1, light: true });
    expect(petalsOn('2026-03-16', w2).level).toBe(0);
    expect(fertilityOn('2026-03-05', w2)).toBe('baixa');
    const marks = dayMarks('2026-03-05', {}, [], w2);
    expect(marks.light).toBe(true);
    expect(marks.fertile).toBe(false);
  });
});

describe('resumo', () => {
  it('dia do ciclo e contagem regressiva', () => {
    const s = summarize(base, DEFAULT_SETTINGS, '2026-03-10');
    expect(s.cycleDay).toBe(13); // 26/02 = dia 1
    expect(s.daysToNext).toBe(16);
    expect(s.lateDays).toBe(0);
    expect(s.petals).toBe(3);
  });

  it('detecta atraso', () => {
    const s = summarize(base, DEFAULT_SETTINGS, '2026-03-29');
    expect(s.lateDays).toBe(3);
    expect(s.fertility).toBe('baixa');
  });

  it('sem registros', () => {
    expect(summarize({}, DEFAULT_SETTINGS, '2026-03-10').hasData).toBe(false);
  });
});

describe('registro vazio', () => {
  it('reconhece entrada sem informação', () => {
    expect(isEmptyEntry({ date: '2026-01-01' })).toBe(true);
    expect(isEmptyEntry({ date: '2026-01-01', notes: '  ', intimacy: false, symptoms: [] })).toBe(true);
    expect(isEmptyEntry({ date: '2026-01-01', weight: 60 })).toBe(false);
    expect(isEmptyEntry({ date: '2026-01-01', mucus: 'creamy' })).toBe(false);
    expect(isEmptyEntry({ date: '2026-01-01', ovTest: 'positive' })).toBe(false);
  });
});

describe('edição de menstruações', () => {
  const e: Entries = {
    ...mk(['2026-03-01', '2026-03-02', '2026-03-03'], 'light'),
    '2026-03-02': { date: '2026-03-02', flow: 'heavy', symptoms: ['Cólica'] },
  };
  const run = getPeriodRuns(e)[0];

  it('excluir tira só o fluxo e mantém sintomas', () => {
    const out = removeRun(e, run);
    expect(out['2026-03-01']).toBeUndefined();
    expect(out['2026-03-02']).toMatchObject({ symptoms: ['Cólica'], flow: undefined });
    expect(getPeriodRuns(out)).toHaveLength(0);
  });

  it('mover e alongar mantém a intensidade dos dias que continuam', () => {
    const out = setRun(e, run, '2026-03-02', 4); // agora 02 a 05
    expect(getPeriodRuns(out)).toEqual([{ start: '2026-03-02', end: '2026-03-05', length: 4 }]);
    expect(out['2026-03-02'].flow).toBe('heavy');
    expect(out['2026-03-03'].flow).toBe('light');
    expect(out['2026-03-05'].flow).toBe('medium');
    expect(out['2026-03-01']).toBeUndefined();
    expect(out['2026-03-02'].symptoms).toEqual(['Cólica']);
  });

  it('adicionar uma nova menstruação', () => {
    const out = setRun(e, null, '2026-03-29', 3);
    expect(getPeriodRuns(out).map((r) => r.start)).toEqual(['2026-03-01', '2026-03-29']);
  });
});

describe('dia do ciclo', () => {
  const starts = ['2026-02-26', '2026-03-26'];
  it('conta a partir do último início até a data', () => {
    expect(cycleDayOn('2026-02-26', starts)).toBe(1);
    expect(cycleDayOn('2026-03-10', starts)).toBe(13);
    expect(cycleDayOn('2026-03-26', starts)).toBe(1); // novo ciclo recomeça em 1
    expect(cycleDayOn('2026-03-27', starts)).toBe(2);
  });
  it('sem início anterior ou muito depois, não mostra número', () => {
    expect(cycleDayOn('2026-02-01', starts)).toBeNull();
    expect(cycleDayOn('2026-06-30', starts)).toBeNull(); // mais de 60 dias depois do último início
  });
});
