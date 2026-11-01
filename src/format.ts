import { diffDays, fromISO } from './cycle';

const short = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const long = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

export const fmtShort = (iso: string) => short.format(fromISO(iso)).replace('.', '');
export const fmtLong = (iso: string) => long.format(fromISO(iso));

export const plural = (n: number, one: string, many: string) => `${n} ${Math.abs(n) === 1 ? one : many}`;

/** Dias de `from` até `to` (negativo se `to` já passou). */
export const daysUntil = (to: string, from: string) => diffDays(to, from);
