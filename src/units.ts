// Conversão entre as unidades guardadas (kg, cm, °C) e as que a pessoa escolhe ver.

export type WeightUnit = 'kg' | 'lb' | 'st';
export type TempUnit = 'c' | 'f';
export type LengthUnit = 'cm' | 'in';

export interface Units {
  weight: WeightUnit;
  temp: TempUnit;
  length: LengthUnit;
}

export const DEFAULT_UNITS: Units = { weight: 'kg', temp: 'c', length: 'cm' };

const LB = 2.2046226218;
const ST = 6.35029318;
const IN = 2.54;

const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

export const weightFromKg = (kg: number, u: WeightUnit) => round(u === 'kg' ? kg : u === 'lb' ? kg * LB : kg / ST);
export const weightToKg = (v: number, u: WeightUnit) => (u === 'kg' ? v : u === 'lb' ? v / LB : v * ST);

export const tempFromC = (c: number, u: TempUnit) => round(u === 'c' ? c : (c * 9) / 5 + 32);
export const tempToC = (v: number, u: TempUnit) => (u === 'c' ? v : ((v - 32) * 5) / 9);

export const lengthFromCm = (cm: number, u: LengthUnit) => round(u === 'cm' ? cm : cm / IN);
export const lengthToCm = (v: number, u: LengthUnit) => (u === 'cm' ? v : v * IN);

export const weightLabel = (u: WeightUnit) => (u === 'kg' ? 'kg' : u === 'lb' ? 'lb' : 'st');
export const tempLabel = (u: TempUnit) => (u === 'c' ? '°C' : '°F');
export const lengthLabel = (u: LengthUnit) => (u === 'cm' ? 'cm' : 'pol');

/** Texto de um valor guardado já convertido, com vírgula decimal (ex.: "61,2"). */
export const fmtNum = (n: number) => String(n).replace('.', ',');

/** Lê o que a pessoa digitou (aceita vírgula). Devolve undefined se vazio ou inválido. */
export function parseNum(text: string): number | undefined {
  const n = parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}
