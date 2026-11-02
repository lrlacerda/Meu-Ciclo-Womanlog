// Lógica pura do ciclo menstrual (sem React), fácil de testar.
// Datas sempre como string 'YYYY-MM-DD'; contas em UTC para evitar problemas de horário de verão.

export type Flow = 'spotting' | 'light' | 'medium' | 'heavy';
export type Mucus = 'none' | 'sticky' | 'creamy' | 'watery' | 'eggwhite';
export type OvTest = 'negative' | 'positive' | 'peak';
export type PregTest = 'negative' | 'positive';

/** Valores sempre em unidades métricas (kg, cm, °C, mmHg); a conversão para exibição fica em units.ts. */
export interface DayEntry {
  date: string;
  flow?: Flow;
  symptoms?: string[];
  moods?: string[];
  intimacy?: boolean;
  condom?: boolean;
  orgasm?: boolean;
  masturbation?: boolean;
  pill?: boolean;
  meds?: string[]; // medicamentos tomados no dia
  mucus?: Mucus;
  ovTest?: OvTest;
  pregTest?: PregTest;
  weight?: number;
  height?: number;
  waist?: number;
  temp?: number;
  sys?: number;
  dia?: number;
  pulse?: number;
  appointment?: string;
  notes?: string;
}

export type Entries = Record<string, DayEntry>;

export type ForecastMode = 'standard' | 'advanced';

export interface Settings {
  cycleLength: number; // duração constante (modo padrão) ou valor inicial (avançado)
  periodLength: number;
  lutealLength: number; // dias entre ovulação e próxima menstruação
  forecast: ForecastMode;
  ignoreLong: boolean; // ignora ciclos anormalmente longos na média
  ignoreLongDays: number;
  menopause: boolean; // desliga as previsões
  simple: boolean; // modo simples: só o essencial da menstruação
}

export const DEFAULT_SETTINGS: Settings = {
  cycleLength: 28,
  periodLength: 5,
  lutealLength: 14,
  forecast: 'advanced',
  ignoreLong: true,
  ignoreLongDays: 60,
  menopause: false,
  simple: false,
};

// ---------- datas ----------
const pad = (n: number) => String(n).padStart(2, '0');
const DAY_MS = 86_400_000;

export const toISO = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

export const fromISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

export const addDays = (s: string, n: number) => toISO(new Date(fromISO(s).getTime() + n * DAY_MS));

export const diffDays = (a: string, b: string) => Math.round((fromISO(a).getTime() - fromISO(b).getTime()) / DAY_MS);

export const todayISO = () => {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
};

// ---------- registros ----------
export const isBleeding = (e?: DayEntry) => !!e && (e.flow === 'light' || e.flow === 'medium' || e.flow === 'heavy');

export function isEmptyEntry(e: DayEntry): boolean {
  return Object.entries(e).every(
    ([k, v]) =>
      k === 'date' ||
      v === undefined ||
      v === false ||
      (Array.isArray(v) && v.length === 0) ||
      (typeof v === 'string' && !v.trim()),
  );
}

export interface PeriodRun {
  start: string;
  end: string;
  length: number;
}

/** Agrupa dias de fluxo (fraco/médio/intenso) em menstruações. Uma lacuna de 1 dia sem registro ainda conta como a mesma. */
export function getPeriodRuns(entries: Entries): PeriodRun[] {
  const days = Object.keys(entries)
    .filter((d) => isBleeding(entries[d]))
    .sort();
  const runs: PeriodRun[] = [];
  for (const d of days) {
    const last = runs[runs.length - 1];
    if (last && diffDays(d, last.end) <= 2) {
      last.end = d;
      last.length = diffDays(d, last.start) + 1;
    } else {
      runs.push({ start: d, end: d, length: 1 });
    }
  }
  return runs;
}

// ---------- edição de menstruações ----------
/** Tira só o fluxo dos dias de uma menstruação; sintomas, notas e demais registros ficam. */
export function removeRun(entries: Entries, run: PeriodRun): Entries {
  const next = { ...entries };
  for (let d = run.start; d <= run.end; d = addDays(d, 1)) {
    const e = next[d];
    if (e && isBleeding(e)) {
      const updated: DayEntry = { ...e, flow: undefined };
      if (isEmptyEntry(updated)) delete next[d];
      else next[d] = updated;
    }
  }
  return next;
}

/**
 * Cria ou move uma menstruação: `old` é a existente (ou null para adicionar),
 * `start` o novo primeiro dia e `length` quantos dias de fluxo. Dias que continuam no período mantêm a intensidade.
 */
export function setRun(entries: Entries, old: PeriodRun | null, start: string, length: number): Entries {
  const kept: Record<string, Flow> = {};
  if (old) for (let d = old.start; d <= old.end; d = addDays(d, 1)) if (isBleeding(entries[d])) kept[d] = entries[d].flow!;
  const next = old ? removeRun(entries, old) : { ...entries };
  for (let i = 0; i < length; i++) {
    const d = addDays(start, i);
    next[d] = { ...(next[d] ?? { date: d }), flow: kept[d] ?? (isBleeding(next[d]) ? next[d].flow : 'medium') };
  }
  return next;
}

/** A menstruação mais recente ainda pode estar em andamento (terminou hoje ou ontem). */
const isOngoing = (last: PeriodRun | undefined, today?: string) => !!today && !!last && diffDays(today, last.end) <= 1;

/**
 * Dia do ciclo de uma data: conta a partir do último início de menstruação (registrado ou previsto) até essa data.
 * `starts` precisa estar em ordem crescente. Passou de 60 dias, devolve null (ciclo sem referência).
 */
export function cycleDayOn(date: string, starts: string[]): number | null {
  let last: string | null = null;
  for (const s of starts) {
    if (s <= date) last = s;
    else break;
  }
  if (!last) return null;
  const d = diffDays(date, last) + 1;
  return d <= 60 ? d : null;
}

// ---------- estatísticas ----------
export interface CycleStats {
  lengths: number[]; // ciclos completos e plausíveis (15–90 dias), do mais antigo ao mais novo
  avgCycle: number | null;
  avgPeriod: number | null;
  min: number | null;
  max: number | null;
  regular: boolean | null; // null = poucos dados
}

const VALID_MIN = 15;
const VALID_MAX = 90;
const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

/** Estatísticas para exibição. Se a última menstruação ainda está em andamento, ela fica fora da média de duração. */
export function cycleStats(runs: PeriodRun[], today?: string): CycleStats {
  const all: number[] = [];
  for (let i = 1; i < runs.length; i++) all.push(diffDays(runs[i].start, runs[i - 1].start));
  const lengths = all.filter((l) => l >= VALID_MIN && l <= VALID_MAX);
  const recent = lengths.slice(-6);
  const min = recent.length ? Math.min(...recent) : null;
  const max = recent.length ? Math.max(...recent) : null;
  const finished = isOngoing(runs[runs.length - 1], today) ? runs.slice(0, -1) : runs;
  return {
    lengths,
    avgCycle: avg(recent),
    avgPeriod: avg(finished.slice(-6).map((r) => r.length)),
    min,
    max,
    regular: recent.length >= 3 && min !== null && max !== null ? max - min <= 7 : null,
  };
}

export interface CycleItem {
  start: string;
  length: number | null; // null = ciclo em andamento
  periodLength: number;
}

/** Lista de ciclos, do mais recente ao mais antigo. */
export function cycleList(runs: PeriodRun[]): CycleItem[] {
  return runs
    .map((r, i) => ({
      start: r.start,
      length: i + 1 < runs.length ? diffDays(runs[i + 1].start, r.start) : null,
      periodLength: r.length,
    }))
    .reverse();
}

// ---------- previsões ----------
export interface Forecast {
  cycleLength: number;
  periodLength: number;
  spread: number; // dias extras de fertilidade (pétalas leves) por variação entre ciclos
  source: 'constant' | 'history';
}

/**
 * Modo padrão: usa a duração constante dos ajustes.
 * Modo avançado: média dos ciclos dos últimos 12 meses (precisa de pelo menos 3); senão cai para o valor constante.
 */
export function forecastParams(runs: PeriodRun[], settings: Settings, today?: string): Forecast {
  const constant: Forecast = { cycleLength: settings.cycleLength, periodLength: settings.periodLength, spread: 0, source: 'constant' };
  if (settings.forecast === 'standard' || runs.length < 2) return constant;

  const cap = settings.ignoreLong ? settings.ignoreLongDays : VALID_MAX;
  const ref = today ?? runs[runs.length - 1].start;
  const cutoff = addDays(ref, -365);
  const recent: number[] = [];
  for (let i = 1; i < runs.length; i++) {
    const len = diffDays(runs[i].start, runs[i - 1].start);
    if (len >= VALID_MIN && len <= cap && runs[i].start >= cutoff) recent.push(len);
  }
  if (recent.length < 3) return constant;

  const finished = isOngoing(runs[runs.length - 1], today) ? runs.slice(0, -1) : runs;
  const period = avg(finished.slice(-6).map((r) => r.length)) ?? settings.periodLength;
  return {
    cycleLength: avg(recent)!,
    periodLength: Math.min(10, Math.max(2, period)),
    spread: Math.min(3, Math.floor((Math.max(...recent) - Math.min(...recent)) / 2)),
    source: 'history',
  };
}

export interface Prediction {
  start: string;
  periodEnd: string;
  ovulation: string;
  fertileStart: string;
  fertileEnd: string;
  spread: number;
}

/** Próximas menstruações a partir do último início registrado. Ovulação = início − fase lútea; janela fértil = 5 dias antes até 1 depois. */
export function predict(entries: Entries, settings: Settings, count = 3, today?: string): Prediction[] {
  if (settings.menopause) return [];
  const runs = getPeriodRuns(entries);
  if (!runs.length) return [];
  const f = forecastParams(runs, settings, today);
  const lastStart = runs[runs.length - 1].start;
  return Array.from({ length: count }, (_, k) => {
    const start = addDays(lastStart, f.cycleLength * (k + 1));
    const ovulation = addDays(start, -settings.lutealLength);
    return {
      start,
      periodEnd: addDays(start, f.periodLength - 1),
      ovulation,
      fertileStart: addDays(ovulation, -5),
      fertileEnd: addDays(ovulation, 1),
      spread: f.spread,
    };
  });
}

export interface FertileWindow {
  ovulation: string;
  fertileStart: string;
  fertileEnd: string;
  spread: number;
  estimated: boolean; // true = futuro; false = estimado olhando para ciclos passados
}

export function fertileWindows(entries: Entries, settings: Settings, preds: Prediction[]): FertileWindow[] {
  if (settings.menopause) return [];
  const runs = getPeriodRuns(entries);
  const out: FertileWindow[] = [];
  for (let i = 1; i < runs.length; i++) {
    const ovulation = addDays(runs[i].start, -settings.lutealLength);
    out.push({ ovulation, fertileStart: addDays(ovulation, -5), fertileEnd: addDays(ovulation, 1), spread: 0, estimated: false });
  }
  for (const p of preds) {
    out.push({ ovulation: p.ovulation, fertileStart: p.fertileStart, fertileEnd: p.fertileEnd, spread: p.spread, estimated: true });
  }
  return out;
}

// ---------- fertilidade em "pétalas" ----------
/** Pétalas (0–4) por distância, em dias, até a ovulação. O pico é o dia anterior e o dia da ovulação. */
const PETALS: Record<number, number> = { [-5]: 1, [-4]: 1, [-3]: 2, [-2]: 3, [-1]: 4, 0: 4, 1: 2 };

export interface Petals {
  level: number; // 0–4
  light: boolean; // pétala leve: dia extra por variação entre ciclos
}

export function petalsOn(date: string, windows: FertileWindow[]): Petals {
  let best: Petals = { level: 0, light: false };
  for (const w of windows) {
    const d = diffDays(date, w.ovulation);
    let level = PETALS[d] ?? 0;
    let light = false;
    if (!level && ((d >= -5 - w.spread && d < -5) || (d > 1 && d <= 1 + w.spread))) {
      level = 1;
      light = true;
    }
    if (level > best.level || (level === best.level && best.light && !light)) best = { level, light };
  }
  return best;
}

export type Fertility = 'baixa' | 'alta' | 'muito alta';

export function fertilityOn(date: string, windows: FertileWindow[]): Fertility {
  const { level, light } = petalsOn(date, windows);
  if (level >= 3) return 'muito alta';
  if (level >= 1 && !light) return 'alta';
  return 'baixa';
}

export interface DayMarks {
  period: boolean;
  spotting: boolean;
  predictedPeriod: boolean;
  fertile: boolean; // pétalas de fertilidade padrão
  light: boolean; // pétala leve
  petals: number;
  ovulation: boolean;
}

export function dayMarks(date: string, entries: Entries, preds: Prediction[], windows: FertileWindow[]): DayMarks {
  const period = isBleeding(entries[date]);
  const p = petalsOn(date, windows);
  return {
    period,
    spotting: entries[date]?.flow === 'spotting',
    predictedPeriod: !period && preds.some((x) => date >= x.start && date <= x.periodEnd),
    fertile: p.level > 0 && !p.light,
    light: p.level > 0 && p.light,
    petals: p.level,
    ovulation: windows.some((w) => w.ovulation === date),
  };
}

// ---------- resumo da tela inicial ----------
export interface Summary {
  hasData: boolean;
  menopause: boolean;
  cycleDay: number | null;
  inPeriod: boolean;
  nextStart: string | null;
  daysToNext: number | null; // negativo = atrasada
  lateDays: number;
  fertility: Fertility;
  petals: number;
  cycleLength: number;
}

export function summarize(entries: Entries, settings: Settings, today: string): Summary {
  const runs = getPeriodRuns(entries);
  const preds = predict(entries, settings, 3, today);
  const windows = fertileWindows(entries, settings, preds);
  const cycleLength = forecastParams(runs, settings, today).cycleLength;
  const inPeriod = isBleeding(entries[today]);
  const base = { menopause: settings.menopause, inPeriod, cycleLength };
  if (!runs.length) {
    return { ...base, hasData: false, cycleDay: null, nextStart: null, daysToNext: null, lateDays: 0, fertility: 'baixa', petals: 0 };
  }
  const cycleDay = diffDays(today, runs[runs.length - 1].start) + 1;
  if (!preds.length) {
    return { ...base, hasData: true, cycleDay: cycleDay >= 1 ? cycleDay : null, nextStart: null, daysToNext: null, lateDays: 0, fertility: 'baixa', petals: 0 };
  }
  const next = preds[0].start;
  const daysToNext = diffDays(next, today);
  const late = daysToNext < 0;
  return {
    ...base,
    hasData: true,
    cycleDay: cycleDay >= 1 ? cycleDay : null,
    nextStart: next,
    daysToNext,
    lateDays: late ? -daysToNext : 0,
    fertility: late ? 'baixa' : fertilityOn(today, windows),
    petals: late ? 0 : petalsOn(today, windows).level,
  };
}
