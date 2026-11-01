import { addDays, cycleList, cycleStats, getPeriodRuns, type CycleItem, type Entries } from './cycle';
import { weightFromKg, weightLabel, fmtNum, type Units } from './units';

export interface Report {
  from: string;
  to: string;
  cycles: CycleItem[]; // do mais antigo ao mais recente
  avgCycle: number | null;
  avgPeriod: number | null;
  minCycle: number | null;
  maxCycle: number | null;
  regular: boolean | null;
  topSymptoms: [string, number][];
  weight: { first: number; last: number; min: number; max: number } | null; // em kg
  bp: { sys: number; dia: number; n: number } | null;
  appointments: { date: string; text: string }[];
  daysLogged: number;
}

/** Resumo dos 12 meses que terminam na data `to` (inclusive). */
export function buildReport(entries: Entries, to: string): Report {
  const from = addDays(to, -364);
  const inRange = Object.values(entries)
    .filter((e) => e.date >= from && e.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date));

  const scoped: Entries = Object.fromEntries(inRange.map((e) => [e.date, e]));
  const runs = getPeriodRuns(scoped);
  const st = cycleStats(runs, to);

  const counts = new Map<string, number>();
  for (const e of inRange) for (const s of e.symptoms ?? []) counts.set(s, (counts.get(s) ?? 0) + 1);

  const weights = inRange.filter((e) => e.weight !== undefined).map((e) => e.weight!);
  const bps = inRange.filter((e) => e.sys !== undefined && e.dia !== undefined);

  return {
    from,
    to,
    cycles: cycleList(runs).reverse(),
    avgCycle: st.avgCycle,
    avgPeriod: st.avgPeriod,
    minCycle: st.min,
    maxCycle: st.max,
    regular: st.regular,
    topSymptoms: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
    weight: weights.length ? { first: weights[0], last: weights[weights.length - 1], min: Math.min(...weights), max: Math.max(...weights) } : null,
    bp: bps.length
      ? { sys: Math.round(bps.reduce((a, e) => a + e.sys!, 0) / bps.length), dia: Math.round(bps.reduce((a, e) => a + e.dia!, 0) / bps.length), n: bps.length }
      : null,
    appointments: inRange.filter((e) => e.appointment?.trim()).map((e) => ({ date: e.date, text: e.appointment!.trim() })),
    daysLogged: inRange.length,
  };
}

const br = (iso: string) => iso.split('-').reverse().join('/');

/** Versão em texto simples, para copiar e colar numa mensagem ou e-mail. */
export function reportText(r: Report, name: string, units: Units): string {
  const w = (kg: number) => `${fmtNum(weightFromKg(kg, units.weight))} ${weightLabel(units.weight)}`;
  const lines = [
    `Relatório de ciclo – ${name}`,
    `Período: ${br(r.from)} a ${br(r.to)}`,
    '',
    `Ciclo médio: ${r.avgCycle ? `${r.avgCycle} dias` : '—'}${r.minCycle && r.maxCycle ? ` (de ${r.minCycle} a ${r.maxCycle})` : ''}`,
    `Menstruação média: ${r.avgPeriod ? `${r.avgPeriod} dias` : '—'}`,
    `Regularidade: ${r.regular === null ? 'poucos dados' : r.regular ? 'regular' : 'irregular'}`,
    '',
    'Início das menstruações:',
    ...(r.cycles.length ? r.cycles.map((c) => `- ${br(c.start)}${c.length ? ` (ciclo de ${c.length} dias)` : ' (em andamento)'}, ${c.periodLength} dias de fluxo`) : ['- nenhuma registrada']),
  ];
  if (r.topSymptoms.length) lines.push('', 'Sintomas mais frequentes:', ...r.topSymptoms.map(([s, n]) => `- ${s}: ${n} dias`));
  if (r.weight) lines.push('', `Peso: de ${w(r.weight.first)} a ${w(r.weight.last)} (mín. ${w(r.weight.min)}, máx. ${w(r.weight.max)})`);
  if (r.bp) lines.push(`Pressão arterial média: ${r.bp.sys}/${r.bp.dia} mmHg (${r.bp.n} ${r.bp.n === 1 ? 'medida' : 'medidas'})`);
  if (r.appointments.length) lines.push('', 'Consultas:', ...r.appointments.map((a) => `- ${br(a.date)}: ${a.text}`));
  return lines.join('\n');
}
