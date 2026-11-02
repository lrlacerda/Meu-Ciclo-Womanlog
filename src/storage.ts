import { DEFAULT_SETTINGS, type DayEntry, type Entries, type Settings } from './cycle';
import { KINDS, type Reminder, type Rule } from './reminders';
import type { Contraction, Kick, Pregnancy } from './pregnancy';
import { DEFAULT_UNITS, type Units } from './units';

const KEY = 'meu-ciclo:v1'; // mesma chave da versão anterior: os dados antigos são migrados ao abrir

export type Theme = 'auto' | 'light' | 'dark';
export type Palette = 'rose' | 'lilac' | 'mint' | 'ocean' | 'sunset';
export const PALETTES: Palette[] = ['rose', 'lilac', 'mint', 'ocean', 'sunset'];

export interface Profile {
  id: string;
  name: string;
  entries: Entries;
  settings: Settings;
  pregnancy: Pregnancy | null;
  reminders: Reminder[];
}

export interface Ui {
  weekStart: 0 | 1; // 0 = domingo, 1 = segunda
  units: Units;
  theme: Theme;
  palette: Palette;
  moon: boolean; // mostrar fases da lua
  onboarded: boolean;
}

export interface AppData {
  version: 2;
  profiles: Profile[];
  activeId: string;
  ui: Ui;
  pinHash?: string;
}

export const LIMITS = {
  cycleLength: [21, 45],
  periodLength: [2, 10],
  lutealLength: [10, 16],
  ignoreLongDays: [35, 90],
} as const;

const newId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const newProfile = (name: string): Profile => ({ id: newId(), name, entries: {}, settings: { ...DEFAULT_SETTINGS }, pregnancy: null, reminders: [] });

export const emptyData = (): AppData => {
  const p = newProfile('Meu perfil');
  return { version: 2, profiles: [p], activeId: p.id, ui: { weekStart: 0, units: { ...DEFAULT_UNITS }, theme: 'auto', palette: 'rose', moon: false, onboarded: false } };
};

export const activeProfile = (d: AppData): Profile => d.profiles.find((p) => p.id === d.activeId) ?? d.profiles[0];

export const updateActive = (d: AppData, fn: (p: Profile) => Profile): AppData => ({
  ...d,
  profiles: d.profiles.map((p) => (p.id === activeProfile(d).id ? fn(p) : p)),
});

// ---------- validação ----------
const clamp = (n: unknown, [min, max]: readonly [number, number], fallback: number) =>
  typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;

const pick = <T extends string>(v: unknown, allowed: readonly T[]): T | undefined => (allowed.includes(v as T) ? (v as T) : undefined);
const pos = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : undefined);
const strs = (a: unknown) => (Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string').slice(0, 40) : undefined);
const medList = (a: unknown): string[] | undefined => {
  if (!Array.isArray(a)) return undefined;
  const out = [...new Set(a.filter((x): x is string => typeof x === 'string').map((x) => x.trim().slice(0, 40)).filter(Boolean))].slice(0, 20);
  return out.length ? out : undefined;
};
const text = (s: unknown, max: number) => (typeof s === 'string' && s.trim() ? s.slice(0, max) : undefined);

function sanitizeEntries(raw: unknown): Entries {
  const entries: Entries = {};
  if (!raw || typeof raw !== 'object') return entries;
  for (const [date, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !v || typeof v !== 'object') continue;
    const e = v as Record<string, unknown>;
    entries[date] = {
      date,
      flow: pick(e.flow, ['spotting', 'light', 'medium', 'heavy']),
      symptoms: strs(e.symptoms),
      moods: strs(e.moods),
      intimacy: e.intimacy === true ? true : undefined,
      condom: e.condom === true ? true : undefined,
      orgasm: e.orgasm === true ? true : undefined,
      masturbation: e.masturbation === true ? true : undefined,
      pill: e.pill === true ? true : undefined,
      meds: medList(e.meds),
      mucus: pick(e.mucus, ['none', 'sticky', 'creamy', 'watery', 'eggwhite']),
      ovTest: pick(e.ovTest, ['negative', 'positive', 'peak']),
      pregTest: pick(e.pregTest, ['negative', 'positive']),
      weight: pos(e.weight),
      height: pos(e.height),
      waist: pos(e.waist),
      temp: pos(e.temp),
      sys: pos(e.sys),
      dia: pos(e.dia),
      pulse: pos(e.pulse),
      appointment: text(e.appointment, 500),
      notes: text(e.notes, 2000),
    } satisfies DayEntry;
  }
  return entries;
}

function sanitizeSettings(raw: unknown): Settings {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  return {
    cycleLength: clamp(s.cycleLength, LIMITS.cycleLength, d.cycleLength),
    periodLength: clamp(s.periodLength, LIMITS.periodLength, d.periodLength),
    lutealLength: clamp(s.lutealLength, LIMITS.lutealLength, d.lutealLength),
    forecast: pick(s.forecast, ['standard', 'advanced']) ?? d.forecast,
    ignoreLong: typeof s.ignoreLong === 'boolean' ? s.ignoreLong : d.ignoreLong,
    ignoreLongDays: clamp(s.ignoreLongDays, LIMITS.ignoreLongDays, d.ignoreLongDays),
    menopause: s.menopause === true,
    simple: s.simple === true,
  };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const date = (v: unknown) => (typeof v === 'string' && DATE_RE.test(v) ? v : undefined);
const int = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : undefined);

function sanitizePregnancy(raw: unknown): Pregnancy | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const lmp = date(r.lmp);
  const due = date(r.due);
  if (!lmp || !due) return null;
  const kicks: Kick[] = (Array.isArray(r.kicks) ? r.kicks : [])
    .slice(-200)
    .map((k): Kick | null => {
      if (!k || typeof k !== 'object') return null;
      const o = k as Record<string, unknown>;
      const d = date(o.date);
      const count = typeof o.count === 'number' && o.count >= 1 ? int(o.count, 1, 999) : undefined; // 0 ou negativo: descarta a sessão
      return d && count ? { id: typeof o.id === 'string' ? o.id.slice(0, 40) : newId(), date: d, count, minutes: int(o.minutes, 0, 600) ?? 0 } : null;
    })
    .filter((k): k is Kick => !!k);
  const contractions: Contraction[] = (Array.isArray(r.contractions) ? r.contractions : [])
    .slice(-300)
    .map((c): Contraction | null => {
      if (!c || typeof c !== 'object') return null;
      const o = c as Record<string, unknown>;
      return typeof o.start === 'number' && typeof o.end === 'number' && Number.isFinite(o.start) && o.end >= o.start ? { start: o.start, end: o.end } : null;
    })
    .filter((c): c is Contraction => !!c);
  const e = r.ended && typeof r.ended === 'object' ? (r.ended as Record<string, unknown>) : null;
  const ended = e && date(e.date) ? { date: date(e.date)!, note: text(e.note, 500) } : undefined;
  return { lmp, due, kicks, contractions, ...(ended ? { ended } : {}) };
}

function sanitizeRule(raw: unknown): Rule | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.type === 'interval') {
    const start = date(r.start);
    const every = int(r.every, 1, 90);
    return start && every ? { type: 'interval', every, start } : null;
  }
  if (r.type === 'afterPeriod') return { type: 'afterPeriod', offset: int(r.offset, 0, 30) ?? 5 };
  if (r.type === 'ovulation') return { type: 'ovulation', offset: int(r.offset, -5, 5) ?? 0 };
  return null;
}

function sanitizeReminders(raw: unknown): Reminder[] {
  if (!Array.isArray(raw)) return [];
  const out: Reminder[] = [];
  const ids = new Set<string>();
  for (const x of raw.slice(0, 30)) {
    if (!x || typeof x !== 'object') continue;
    const o = x as Record<string, unknown>;
    const kind = KINDS.find((k) => k.id === o.kind)?.id;
    const rule = sanitizeRule(o.rule);
    const time = typeof o.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(o.time) ? o.time : undefined;
    if (!kind || !rule || !time) continue;
    let id = typeof o.id === 'string' && o.id ? o.id.slice(0, 40) : newId();
    while (ids.has(id)) id = newId();
    ids.add(id);
    out.push({ id, kind, label: text(o.label, 60) ?? KINDS.find((k) => k.id === kind)!.label, time, rule, enabled: o.enabled !== false, lastDone: date(o.lastDone) });
  }
  return out;
}

function sanitizeProfile(raw: unknown, fallbackName: string): Profile | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  return {
    id: typeof r.id === 'string' && r.id ? r.id.slice(0, 40) : newId(),
    name: text(r.name, 40) ?? fallbackName,
    entries: sanitizeEntries(r.entries),
    settings: sanitizeSettings(r.settings),
    pregnancy: sanitizePregnancy(r.pregnancy),
    reminders: sanitizeReminders(r.reminders),
  };
}

function sanitizeUi(raw: unknown, onboardedDefault: boolean): Ui {
  const u = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const un = (u.units && typeof u.units === 'object' ? u.units : {}) as Record<string, unknown>;
  return {
    weekStart: u.weekStart === 1 ? 1 : 0,
    units: {
      weight: pick(un.weight, ['kg', 'lb', 'st']) ?? DEFAULT_UNITS.weight,
      temp: pick(un.temp, ['c', 'f']) ?? DEFAULT_UNITS.temp,
      length: pick(un.length, ['cm', 'in']) ?? DEFAULT_UNITS.length,
    },
    theme: pick(u.theme, ['auto', 'light', 'dark']) ?? 'auto',
    palette: pick(u.palette, PALETTES) ?? 'rose',
    moon: u.moon === true,
    onboarded: typeof u.onboarded === 'boolean' ? u.onboarded : onboardedDefault,
  };
}

/** Valida qualquer objeto vindo do disco ou de um arquivo importado. Aceita o formato antigo (um único perfil). */
export function sanitize(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const pinHash = typeof r.pinHash === 'string' && r.pinHash.length === 64 ? r.pinHash : undefined;

  if (Array.isArray(r.profiles)) {
    const profiles = r.profiles
      .slice(0, 12)
      .map((p, i) => sanitizeProfile(p, `Perfil ${i + 1}`))
      .filter((p): p is Profile => !!p);
    if (!profiles.length) return null;
    const ids = new Set<string>();
    for (const p of profiles) {
      while (ids.has(p.id)) p.id = newId();
      ids.add(p.id);
    }
    const activeId = typeof r.activeId === 'string' && ids.has(r.activeId) ? r.activeId : profiles[0].id;
    return { version: 2, profiles, activeId, ui: sanitizeUi(r.ui, true), pinHash };
  }

  // formato antigo: { entries, settings }
  const p = sanitizeProfile({ name: 'Meu perfil', entries: r.entries, settings: r.settings }, 'Meu perfil');
  if (!p) return null;
  return { version: 2, profiles: [p], activeId: p.id, ui: sanitizeUi(undefined, true), pinHash };
}

export function load(): AppData {
  try {
    const txt = localStorage.getItem(KEY);
    if (txt) return sanitize(JSON.parse(txt)) ?? emptyData();
  } catch {
    /* armazenamento indisponível: segue em memória */
  }
  return emptyData();
}

export function save(data: AppData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* sem armazenamento: os dados ficam só na sessão */
  }
}

export function parseImport(text: string): AppData | null {
  try {
    return sanitize(JSON.parse(text));
  } catch {
    return null;
  }
}

/** Backup sem o PIN. */
export function backupJSON(data: AppData, pretty = true): string {
  const { pinHash: _pin, ...rest } = data;
  return JSON.stringify(rest, null, pretty ? 2 : undefined);
}

export function downloadBackup(data: AppData): void {
  const blob = new Blob([backupJSON(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `meu-ciclo-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function hashPin(pin: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`meu-ciclo:${pin}`));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

export const canHashPin = () => typeof crypto !== 'undefined' && !!crypto.subtle;
