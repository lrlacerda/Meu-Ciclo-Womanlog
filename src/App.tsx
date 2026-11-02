import { useEffect, useMemo, useState } from 'react';
import { Calendar } from './components/Calendar';
import { ContractionTimer } from './components/ContractionTimer';
import { CycleEditor } from './components/CycleEditor';
import { DayEditor } from './components/DayEditor';
import { Home } from './components/Home';
import { Icon, type IconName } from './components/Icon';
import { KickCounter } from './components/KickCounter';
import { Lock } from './components/Lock';
import { Onboarding } from './components/Onboarding';
import { PregnancyHome } from './components/PregnancyHome';
import { DueReminders } from './components/Reminders';
import { Report } from './components/Report';
import { Settings } from './components/Settings';
import { Stats } from './components/Stats';
import { addDays, fertileWindows, isEmptyEntry, predict, removeRun, setRun, summarize, todayISO, type DayEntry, type PeriodRun, type Settings as CycleSettings } from './cycle';
import type { Pregnancy } from './pregnancy';
import { paletteColor } from './palettes';
import { buildCtx, dueOn, type Reminder } from './reminders';
import { activeProfile, load, save, updateActive, type AppData } from './storage';

type Tab = 'home' | 'calendar' | 'stats' | 'settings';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Início', icon: 'home' },
  { id: 'calendar', label: 'Calendário', icon: 'calendar' },
  { id: 'stats', label: 'Visão', icon: 'chart' },
  { id: 'settings', label: 'Ajustes', icon: 'cog' },
];

function useToday() {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const refresh = () => setToday(todayISO());
    document.addEventListener('visibilitychange', refresh);
    const id = setInterval(refresh, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      clearInterval(id);
    };
  }, []);
  return today;
}

/** Notificações dos lembretes de hoje. Só tocam enquanto o app está aberto (limite dos navegadores sem servidor). */
function useReminderNotifications(due: Reminder[]) {
  const key = due.map((r) => `${r.id}@${r.time}@${r.label}`).join('|');
  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const timers = due.map((r) => {
      const [h, m] = r.time.split(':').map(Number);
      const at = new Date();
      at.setHours(h, m, 0, 0);
      const ms = at.getTime() - Date.now();
      if (ms < 0 || ms > 86_400_000) return null;
      return setTimeout(() => {
        try {
          new Notification(r.label, { body: 'Toque para abrir o Meu Ciclo', tag: r.id });
        } catch {
          /* sem permissão ou sem suporte */
        }
      }, ms);
    });
    return () => timers.forEach((t) => t && clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

export default function App() {
  const [data, setData] = useState<AppData>(load);
  const [tab, setTab] = useState<Tab>('home');
  const [editing, setEditing] = useState<string | null>(null);
  const [runEdit, setRunEdit] = useState<{ run: PeriodRun | null } | null>(null);
  const [sheet, setSheet] = useState<'kicks' | 'contractions' | null>(null);
  const [reporting, setReporting] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const today = useToday();

  const profile = activeProfile(data);
  const { entries, settings, pregnancy, reminders } = profile;
  const pregnant = !!pregnancy && !pregnancy.ended;
  const simple = settings.simple;

  useEffect(() => save(data), [data]);

  // tema: "auto" segue o aparelho
  useEffect(() => {
    const root = document.documentElement;
    if (data.ui.theme === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', data.ui.theme);
  }, [data.ui.theme]);

  // paleta de cores e cor da barra do navegador
  useEffect(() => {
    document.documentElement.setAttribute('data-palette', data.ui.palette);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paletteColor(data.ui.palette));
  }, [data.ui.palette]);

  // durante a gravidez não há previsão de menstruação nem de fertilidade
  const preds = useMemo(() => (pregnant ? [] : predict(entries, settings, 3, today)), [pregnant, entries, settings, today]);
  const windows = useMemo(() => (simple ? [] : fertileWindows(entries, settings, preds)), [simple, entries, settings, preds]);
  const summary = useMemo(() => summarize(entries, settings, today), [entries, settings, today]);
  const ctx = useMemo(() => buildCtx(entries, settings, today), [entries, settings, today]);
  const due = useMemo(() => dueOn(reminders, today, ctx), [reminders, today, ctx]);
  useReminderNotifications(due);

  const knownMeds = useMemo(() => {
    const count = new Map<string, number>();
    for (const e of Object.values(entries)) for (const m of e.meds ?? []) count.set(m, (count.get(m) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([m]) => m);
  }, [entries]);

  const setEntry = (entry: DayEntry) =>
    setData((d) =>
      updateActive(d, (p) => {
        const next = { ...p.entries };
        if (isEmptyEntry(entry)) delete next[entry.date];
        else next[entry.date] = entry;
        return { ...p, entries: next };
      }),
    );

  const setPregnancy = (pregnancy: Pregnancy) => setData((d) => updateActive(d, (p) => ({ ...p, pregnancy })));

  const markDone = (r: Reminder) =>
    setData((d) =>
      updateActive(d, (p) => ({
        ...p,
        reminders: p.reminders.map((x) => (x.id === r.id ? { ...x, lastDone: today } : x)),
        entries: r.kind === 'pill' ? { ...p.entries, [today]: { ...(p.entries[today] ?? { date: today }), pill: true } } : p.entries,
      })),
    );

  const finishOnboarding = (s: CycleSettings, weekStart: 0 | 1, lastStart: string | null) =>
    setData((d) => {
      const withSettings = updateActive(d, (p) => {
        const next = { ...p.entries };
        if (lastStart)
          for (let i = 0; i < s.periodLength; i++) {
            const date = addDays(lastStart, i);
            if (date <= todayISO()) next[date] = { ...(next[date] ?? { date }), flow: 'medium' };
          }
        return { ...p, settings: { ...p.settings, ...s }, entries: next };
      });
      return { ...withSettings, ui: { ...withSettings.ui, weekStart, onboarded: true } };
    });

  if (data.pinHash && !unlocked) return <Lock pinHash={data.pinHash} onUnlock={() => setUnlocked(true)} />;
  if (!data.ui.onboarded) return <Onboarding data={data} onFinish={finishOnboarding} onRestore={setData} />;

  return (
    <div className="app">
      <header className="top">
        <h1>
          <Icon name="flower" size={22} /> Meu Ciclo
        </h1>
        {data.profiles.length > 1 && <span className="who">{profile.name}</span>}
      </header>

      <main className="content">
        {tab === 'home' && (
          <>
            <DueReminders due={due} onDone={markDone} />
            {pregnant && pregnancy ? (
              <PregnancyHome preg={pregnancy} today={today} onOpenToday={() => setEditing(today)} onKicks={() => setSheet('kicks')} onContractions={() => setSheet('contractions')} />
            ) : (
              <Home
                summary={summary}
                simple={simple}
                today={today}
                todayEntry={entries[today]}
                onOpenToday={() => setEditing(today)}
                onStartPeriod={() => setEntry({ ...(entries[today] ?? { date: today }), flow: 'medium' })}
              />
            )}
          </>
        )}
        {tab === 'calendar' && <Calendar entries={entries} preds={preds} windows={windows} today={today} weekStart={data.ui.weekStart} moon={data.ui.moon} simple={simple} summary={pregnant ? null : summary} showCycleDay={!pregnant && !settings.menopause} onPick={setEditing} />}
        {tab === 'stats' && <Stats entries={entries} today={today} units={data.ui.units} onOpenReport={() => setReporting(true)} onEditRun={(run) => setRunEdit({ run })} />}
        {tab === 'settings' && <Settings data={data} today={today} ctx={ctx} onChange={setData} />}
      </main>

      {(tab === 'home' || tab === 'calendar') && (
        <button className="fab" aria-label="Adicionar registro" onClick={() => setEditing(today)}>
          <Icon name="plus" size={28} />
        </button>
      )}

      <nav className="tabs" aria-label="Navegação">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} size={24} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {editing && <DayEditor key={`${profile.id}-${editing}`} date={editing} entry={entries[editing]} units={data.ui.units} moon={data.ui.moon} simple={simple} knownMeds={knownMeds} onChange={setEntry} onClose={() => setEditing(null)} />}
      {reporting && <Report entries={entries} name={profile.name} units={data.ui.units} onClose={() => setReporting(false)} />}
      {runEdit && (
        <CycleEditor
          run={runEdit.run}
          defaultLength={settings.periodLength}
          onClose={() => setRunEdit(null)}
          onSave={(start, length) => {
            setData((d) => updateActive(d, (p) => ({ ...p, entries: setRun(p.entries, runEdit.run, start, length) })));
            setRunEdit(null);
          }}
          onDelete={() => {
            const run = runEdit.run;
            if (run) setData((d) => updateActive(d, (p) => ({ ...p, entries: removeRun(p.entries, run) })));
            setRunEdit(null);
          }}
        />
      )}
      {sheet === 'kicks' && pregnancy && <KickCounter preg={pregnancy} onChange={setPregnancy} onClose={() => setSheet(null)} />}
      {sheet === 'contractions' && pregnancy && <ContractionTimer preg={pregnancy} onChange={setPregnancy} onClose={() => setSheet(null)} />}
    </div>
  );
}
