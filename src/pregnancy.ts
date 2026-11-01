import { addDays, diffDays } from './cycle';

export const PREGNANCY_DAYS = 280; // 40 semanas contadas a partir da última menstruação

export interface Kick {
  id: string;
  date: string;
  count: number;
  minutes: number;
}

export interface Contraction {
  start: number; // epoch em ms
  end: number;
}

export interface Pregnancy {
  lmp: string; // 1º dia da última menstruação
  due: string; // data provável do parto
  kicks: Kick[];
  contractions: Contraction[];
  ended?: { date: string; note?: string };
}

export const dueFromLmp = (lmp: string) => addDays(lmp, PREGNANCY_DAYS);
export const lmpFromDue = (due: string) => addDays(due, -PREGNANCY_DAYS);

export const newPregnancy = (opts: { lmp: string } | { due: string }): Pregnancy =>
  'lmp' in opts
    ? { lmp: opts.lmp, due: dueFromLmp(opts.lmp), kicks: [], contractions: [] }
    : { lmp: lmpFromDue(opts.due), due: opts.due, kicks: [], contractions: [] };

export interface GestationalAge {
  weeks: number;
  days: number;
  totalDays: number;
}

export function gestationalAge(lmp: string, today: string): GestationalAge {
  const totalDays = Math.max(0, diffDays(today, lmp));
  return { weeks: Math.floor(totalDays / 7), days: totalDays % 7, totalDays };
}

export const trimesterOf = (weeks: number): 1 | 2 | 3 => (weeks < 14 ? 1 : weeks < 28 ? 2 : 3);

export const progressOf = (totalDays: number) => Math.min(1, Math.max(0, totalDays / PREGNANCY_DAYS));

// ---------- contrações ----------
export interface ContractionStats {
  count: number;
  avgDuration: number | null; // segundos
  avgInterval: number | null; // segundos, do início de uma ao início da seguinte
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function contractionStats(list: Contraction[]): ContractionStats {
  const sorted = [...list].sort((a, b) => a.start - b.start);
  const intervals = sorted.slice(1).map((c, i) => (c.start - sorted[i].start) / 1000);
  return { count: sorted.length, avgDuration: avg(sorted.map((c) => (c.end - c.start) / 1000)), avgInterval: avg(intervals) };
}

/**
 * Aviso baseado na regra 5-1-1: contrações a cada ~5 minutos, durando ~1 minuto, por pelo menos 1 hora.
 * É só um lembrete para procurar orientação; não substitui a equipe médica.
 */
export function fiveOneOne(list: Contraction[], nowMs: number): boolean {
  const recent = list.filter((c) => c.start >= nowMs - 3_600_000);
  if (recent.length < 10) return false;
  const st = contractionStats(recent);
  return st.avgInterval !== null && st.avgDuration !== null && st.avgInterval <= 330 && st.avgDuration >= 50;
}

export const fmtDuration = (seconds: number) => {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
