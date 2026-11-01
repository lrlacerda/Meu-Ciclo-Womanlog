import { fromISO } from './cycle';

// Fase da lua por aproximação astronômica simples (mês sinódico médio).
// Erro de no máximo algumas horas, suficiente para um ícone de calendário.
const SYNODIC = 29.530588853; // dias
const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14); // lua nova de referência (UTC)
const DAY_MS = 86_400_000;

export const MOON_NAMES = ['Lua nova', 'Lua crescente', 'Quarto crescente', 'Gibosa crescente', 'Lua cheia', 'Gibosa minguante', 'Quarto minguante', 'Lua minguante'];
export const MOON_ICONS = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];

/** Idade da lua em dias (0 = lua nova) ao meio-dia UTC da data. */
export function moonAge(date: string): number {
  const days = (fromISO(date).getTime() + DAY_MS / 2 - NEW_MOON_REF) / DAY_MS;
  return ((days % SYNODIC) + SYNODIC) % SYNODIC;
}

export interface MoonPhase {
  index: number; // 0–7
  name: string;
  icon: string;
  age: number;
}

export function moonPhase(date: string): MoonPhase {
  const age = moonAge(date);
  const index = Math.floor((age / SYNODIC) * 8 + 0.5) % 8;
  return { index, name: MOON_NAMES[index], icon: MOON_ICONS[index], age };
}

const quarterAt = (t: number) => {
  const cycles = (t - NEW_MOON_REF) / DAY_MS / SYNODIC;
  return Math.floor((cycles - Math.floor(cycles)) * 4);
};

/**
 * Fase principal que acontece durante o dia (UTC): 0 = lua nova, 2 = quarto crescente, 4 = lua cheia,
 * 6 = quarto minguante. Devolve null nos outros dias, para o calendário marcar só um dia por fase.
 */
export function moonMilestone(date: string): 0 | 2 | 4 | 6 | null {
  const start = fromISO(date).getTime();
  const before = quarterAt(start);
  const after = quarterAt(start + DAY_MS);
  return before === after ? null : ((after * 2) as 0 | 2 | 4 | 6);
}
