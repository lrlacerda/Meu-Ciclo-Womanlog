import { useRef, useState, type ReactNode } from 'react';
import { todayISO, type Settings as S } from '../cycle';
import { modeOf, withMode, type Mode } from '../modes';
import { PALETTE_INFO } from '../palettes';
import { newPregnancy } from '../pregnancy';
import type { Ctx } from '../reminders';
import {
  LIMITS,
  activeProfile,
  backupJSON,
  canHashPin,
  downloadBackup,
  hashPin,
  newProfile,
  parseImport,
  updateActive,
  type AppData,
  type Theme,
  type Ui,
} from '../storage';
import { Confirm } from './Confirm';
import { Icon, type IconName } from './Icon';
import { ModeCards } from './ModeCards';
import { RemindersSection } from './Reminders';

interface Props {
  data: AppData;
  today: string;
  ctx: Ctx;
  onChange: (d: AppData) => void;
}

type Page = 'menu' | 'perfis' | 'ciclo' | 'gravidez' | 'lembretes' | 'temas' | 'codigo' | 'unidades' | 'semana' | 'backup' | 'sobre';

const TITLES: Record<Page, string> = {
  menu: 'Ajustes',
  perfis: 'Perfis',
  ciclo: 'Duração do ciclo e previsão',
  gravidez: 'Modo gravidez',
  lembretes: 'Lembretes',
  temas: 'Temas',
  codigo: 'Código de acesso',
  unidades: 'Unidades de medida',
  semana: 'A semana começa com',
  backup: 'Backup e dados',
  sobre: 'Sobre e privacidade',
};

function Num({ label, hint, value, limits, onChange }: { label: string; hint?: string; value: number; limits: readonly [number, number]; onChange: (n: number) => void }) {
  return (
    <div className="num">
      <span>
        {label}
        {hint && <small className="muted">{hint}</small>}
      </span>
      <div className="stepper">
        <button className="icon-btn" aria-label={`Diminuir ${label}`} onClick={() => onChange(Math.max(limits[0], value - 1))}>
          −
        </button>
        <b>{value}</b>
        <button className="icon-btn" aria-label={`Aumentar ${label}`} onClick={() => onChange(Math.min(limits[1], value + 1))}>
          +
        </button>
      </div>
    </div>
  );
}

function Seg<T extends string | number>({ label, items, value, onPick }: { label: string; items: { id: T; label: string }[]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="num">
      <span>{label}</span>
      <div className="seg small" role="radiogroup" aria-label={label}>
        {items.map((it) => (
          <button key={String(it.id)} role="radio" aria-checked={value === it.id} className={value === it.id ? 'on' : ''} onClick={() => onPick(it.id)}>
            {it.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Switch({ label, hint, on, onChange }: { label: string; hint?: ReactNode; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="switch">
      <span>
        {label}
        {hint && <small className="muted">{hint}</small>}
      </span>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Row({ icon, tint, title, hint, onClick }: { icon: IconName; tint: string; title: string; hint?: string; onClick: () => void }) {
  return (
    <button className="menu-row" onClick={onClick}>
      <span className={`mi ${tint}`}>
        <Icon name={icon} size={24} />
      </span>
      <span className="mt">
        {title}
        {hint && <small className="muted">{hint}</small>}
      </span>
      <Icon name="next" size={18} className="chev" />
    </button>
  );
}

export function Settings({ data, today, ctx, onChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [page, setPage] = useState<Page>('menu');
  const [msg, setMsg] = useState('');
  const [pin, setPin] = useState('');
  const [newName, setNewName] = useState('');
  const [pregBasis, setPregBasis] = useState<'lmp' | 'due'>('lmp');
  const [pregDate, setPregDate] = useState('');
  const [endDate, setEndDate] = useState(todayISO());
  const [endNote, setEndNote] = useState('');
  const profile = activeProfile(data);
  const s = profile.settings;
  const mode = modeOf(profile);

  const set = (p: Partial<S>) => onChange(updateActive(data, (pr) => ({ ...pr, settings: { ...pr.settings, ...p } })));
  const setUi = (p: Partial<Ui>) => onChange({ ...data, ui: { ...data.ui, ...p } });
  const go = (p: Page) => {
    setMsg('');
    setPage(p);
  };

  const pickMode = (m: Mode) => {
    if (m === 'gravidez' || mode === 'gravidez') return go('gravidez');
    onChange(updateActive(data, (p) => ({ ...p, settings: withMode(p.settings, m) })));
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const parsed = parseImport(await f.text());
    if (!parsed) {
      setMsg('Arquivo inválido. Use um backup exportado por este app.');
      return;
    }
    const days = parsed.profiles.reduce((n, p) => n + Object.keys(p.entries).length, 0);
    onChange({ ...parsed, pinHash: data.pinHash, ui: { ...parsed.ui, onboarded: true } });
    setMsg(`Backup importado: ${parsed.profiles.length} perfil(is), ${days} dias registrados.`);
    if (fileRef.current) fileRef.current.value = '';
  };

  const copyBackup = async () => {
    try {
      await navigator.clipboard.writeText(backupJSON(data, false));
      setMsg('Backup copiado. Cole em um arquivo .json para guardar.');
    } catch {
      setMsg('Não consegui copiar neste navegador. Use o botão Exportar.');
    }
  };

  const savePin = async () => {
    if (!/^\d{4}$/.test(pin)) {
      setMsg('O PIN precisa ter 4 números.');
      return;
    }
    onChange({ ...data, pinHash: await hashPin(pin) });
    setPin('');
    setMsg('PIN ativado. Ele será pedido ao abrir o app.');
  };

  const addProfile = () => {
    const name = newName.trim().slice(0, 40);
    if (!name) return;
    const p = newProfile(name);
    onChange({ ...data, profiles: [...data.profiles, p], activeId: p.id });
    setNewName('');
  };

  const removeProfile = () => {
    const rest = data.profiles.filter((p) => p.id !== profile.id);
    if (!rest.length) return;
    onChange({ ...data, profiles: rest, activeId: rest[0].id });
  };

  const note = msg && (
    <p className="note" role="status">
      {msg}
    </p>
  );

  // ---------- menu ----------
  if (page === 'menu') {
    return (
      <>
        <h2 className="sec-title">Modo do aplicativo</h2>
        <ModeCards mode={mode} onPick={pickMode} />

        <section className="card menu">
          <Row icon="users" tint="t-teal" title="Perfis" hint={data.profiles.length > 1 ? `${data.profiles.length} perfis · ativo: ${profile.name}` : profile.name} onClick={() => go('perfis')} />
          <Row icon="palette" tint="t-pink" title="Temas" onClick={() => go('temas')} />
          <Row icon="bell" tint="t-green" title="Lembretes" hint={profile.reminders.length ? `${profile.reminders.filter((r) => r.enabled).length} ativos` : undefined} onClick={() => go('lembretes')} />
          <Row icon="ring" tint="t-magenta" title="Duração do ciclo e previsão" hint={s.forecast === 'advanced' ? 'Modo avançado' : 'Modo padrão'} onClick={() => go('ciclo')} />
          <Row icon="key" tint="t-orange" title="Código de acesso" hint={data.pinHash ? 'Ativado' : 'Desativado'} onClick={() => go('codigo')} />
          <label className="menu-row as-switch">
            <span className="mi t-yellow">
              <Icon name="moon" size={24} />
            </span>
            <span className="mt">
              Mostrar fases da lua
              <small className="muted">Ícones no calendário e no registro do dia</small>
            </span>
            <input type="checkbox" aria-label="Mostrar fases da lua" checked={data.ui.moon} onChange={(e) => setUi({ moon: e.target.checked })} />
          </label>
          <Row icon="ruler" tint="t-orange" title="Unidades de medida" onClick={() => go('unidades')} />
          <Row icon="week" tint="t-purple" title="A semana começa com" hint={data.ui.weekStart === 1 ? 'Segunda-feira' : 'Domingo'} onClick={() => go('semana')} />
          <Row icon="cloud" tint="t-blue" title="Backup e dados" onClick={() => go('backup')} />
          <Row icon="shield" tint="t-teal" title="Sobre e privacidade" onClick={() => go('sobre')} />
        </section>
      </>
    );
  }

  // ---------- subpáginas ----------
  let body: ReactNode = null;

  if (page === 'perfis') {
    body = (
      <section className="card">
        <p className="muted small">Cada perfil tem seu próprio calendário e ajustes, guardados neste aparelho.</p>
        <ul className="profiles" role="radiogroup" aria-label="Perfil ativo">
          {data.profiles.map((p) => (
            <li key={p.id}>
              <button role="radio" aria-checked={p.id === profile.id} className={p.id === profile.id ? 'on' : ''} onClick={() => onChange({ ...data, activeId: p.id })}>
                {p.name}
              </button>
            </li>
          ))}
        </ul>
        <div className="pin-row">
          <input placeholder="Nome do perfil" value={profile.name} maxLength={40} aria-label="Nome do perfil ativo" onChange={(e) => onChange(updateActive(data, (p) => ({ ...p, name: e.target.value || 'Perfil' })))} />
        </div>
        <div className="pin-row" style={{ marginTop: '.6rem' }}>
          <input placeholder="Novo perfil" value={newName} maxLength={40} aria-label="Nome do novo perfil" onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addProfile()} />
          <button className="btn small" onClick={addProfile} disabled={!newName.trim() || data.profiles.length >= 12}>
            Adicionar
          </button>
        </div>
        <div style={{ marginTop: '.6rem' }}>
          <Confirm label="Excluir este perfil" confirmLabel="Excluir de vez" disabled={data.profiles.length < 2} onConfirm={removeProfile} />
        </div>
      </section>
    );
  }

  if (page === 'ciclo') {
    body = (
      <section className="card">
        <Seg
          label="Modo"
          value={s.forecast}
          items={[
            { id: 'standard', label: 'Padrão' },
            { id: 'advanced', label: 'Avançado' },
          ]}
          onPick={(forecast) => set({ forecast })}
        />
        <p className="muted small">
          {s.forecast === 'standard'
            ? 'Usa sempre a duração do ciclo que você definiu abaixo.'
            : 'Usa a média dos ciclos dos últimos 12 meses (precisa de pelo menos 3 ciclos registrados) e marca pétalas leves nos dias extras, quando seus ciclos variam. Antes disso, usa a duração definida abaixo.'}
        </p>
        <Num label="Duração do ciclo" hint="dias" value={s.cycleLength} limits={LIMITS.cycleLength} onChange={(n) => set({ cycleLength: n })} />
        <Num label="Duração da menstruação" hint="dias" value={s.periodLength} limits={LIMITS.periodLength} onChange={(n) => set({ periodLength: n })} />
        <Num label="Fase lútea" hint="ovulação até a menstruação" value={s.lutealLength} limits={LIMITS.lutealLength} onChange={(n) => set({ lutealLength: n })} />
        {s.forecast === 'advanced' && (
          <>
            <Switch label="Ignorar ciclos anormalmente longos" on={s.ignoreLong} onChange={(ignoreLong) => set({ ignoreLong })} />
            {s.ignoreLong && <Num label="Ciclos maiores que" hint="dias" value={s.ignoreLongDays} limits={LIMITS.ignoreLongDays} onChange={(n) => set({ ignoreLongDays: n })} />}
          </>
        )}
        <p className="muted small">A menopausa e o modo simples ficam em “Modo do aplicativo”, no topo dos Ajustes.</p>
      </section>
    );
  }

  if (page === 'gravidez') {
    body = (
      <section className="card">
        {!profile.pregnancy && (
          <>
            <p className="muted small">Mostra semanas de gestação, data provável do parto, contador de movimentos e cronômetro de contrações.</p>
            <Seg
              label="Calcular a partir de"
              value={pregBasis}
              items={[
                { id: 'lmp', label: 'Última menstruação' },
                { id: 'due', label: 'Data provável' },
              ]}
              onPick={setPregBasis}
            />
            <label>
              {pregBasis === 'lmp' ? 'Primeiro dia da última menstruação' : 'Data provável do parto'}
              <input type="date" value={pregDate} onChange={(e) => setPregDate(e.target.value)} />
            </label>
            <div style={{ marginTop: '.6rem' }}>
              <button
                className="btn small"
                disabled={!pregDate}
                onClick={() => {
                  onChange(updateActive(data, (p) => ({ ...p, pregnancy: newPregnancy(pregBasis === 'lmp' ? { lmp: pregDate } : { due: pregDate }) })));
                  setPregDate('');
                }}
              >
                Iniciar modo gravidez
              </button>
            </div>
          </>
        )}
        {profile.pregnancy && !profile.pregnancy.ended && (
          <>
            <p className="muted small">
              Última menstruação em {profile.pregnancy.lmp.split('-').reverse().join('/')} · data provável {profile.pregnancy.due.split('-').reverse().join('/')}.
            </p>
            <label>
              Data do parto ou do fim da gravidez
              <input type="date" value={endDate} max={todayISO()} onChange={(e) => setEndDate(e.target.value)} />
            </label>
            <label className="block">
              Nota (opcional)
              <input value={endNote} maxLength={200} onChange={(e) => setEndNote(e.target.value)} />
            </label>
            <div style={{ marginTop: '.6rem' }}>
              <Confirm
                label="Encerrar gravidez"
                confirmLabel="Encerrar"
                onConfirm={() => onChange(updateActive(data, (p) => ({ ...p, pregnancy: p.pregnancy ? { ...p.pregnancy, ended: { date: endDate, note: endNote.trim() || undefined } } : null })))}
              />
            </div>
          </>
        )}
        {profile.pregnancy?.ended && (
          <>
            <p className="muted small">Gravidez encerrada em {profile.pregnancy.ended.date.split('-').reverse().join('/')}. Volte ao modo ciclo quando quiser; as previsões usam o histórico de menstruações.</p>
            <Confirm label="Voltar ao modo ciclo" confirmLabel="Voltar" onConfirm={() => onChange(updateActive(data, (p) => ({ ...p, pregnancy: null })))} />
          </>
        )}
      </section>
    );
  }

  if (page === 'lembretes') {
    body = <RemindersSection reminders={profile.reminders} today={today} ctx={ctx} onChange={(reminders) => onChange(updateActive(data, (p) => ({ ...p, reminders })))} />;
  }

  if (page === 'temas') {
    body = (
      <>
        <section className="card">
          <h3>Cores</h3>
          <div className="swatches" role="radiogroup" aria-label="Paleta de cores">
            {PALETTE_INFO.map((p) => (
              <button key={p.id} role="radio" aria-checked={data.ui.palette === p.id} className={`swatch ${data.ui.palette === p.id ? 'on' : ''}`} onClick={() => setUi({ palette: p.id })}>
                <i style={{ background: `linear-gradient(135deg, ${p.c2}, ${p.c1})` }}>{data.ui.palette === p.id && <Icon name="check" size={20} />}</i>
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="card">
          <Seg<Theme>
            label="Aparência"
            value={data.ui.theme}
            items={[
              { id: 'auto', label: 'Auto' },
              { id: 'light', label: 'Claro' },
              { id: 'dark', label: 'Escuro' },
            ]}
            onPick={(theme) => setUi({ theme })}
          />
        </section>
      </>
    );
  }

  if (page === 'codigo') {
    body = (
      <section className="card">
        <p className="muted small">Peça um PIN de 4 números ao abrir o app. Fica só neste aparelho e não vai no backup.</p>
        {data.pinHash ? (
          <Confirm label="Remover PIN" confirmLabel="Remover" onConfirm={() => onChange({ ...data, pinHash: undefined })} />
        ) : canHashPin() ? (
          <div className="pin-row">
            <input inputMode="numeric" maxLength={4} placeholder="PIN de 4 números" value={pin} aria-label="PIN de 4 números" onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
            <button className="btn small" onClick={savePin}>
              Ativar PIN
            </button>
          </div>
        ) : (
          <p className="muted small">PIN indisponível neste navegador (exige conexão segura).</p>
        )}
        {note}
      </section>
    );
  }

  if (page === 'unidades') {
    body = (
      <section className="card">
        <Seg
          label="Peso"
          value={data.ui.units.weight}
          items={[
            { id: 'kg', label: 'kg' },
            { id: 'lb', label: 'lb' },
            { id: 'st', label: 'st' },
          ]}
          onPick={(weight) => setUi({ units: { ...data.ui.units, weight } })}
        />
        <Seg
          label="Temperatura"
          value={data.ui.units.temp}
          items={[
            { id: 'c', label: '°C' },
            { id: 'f', label: '°F' },
          ]}
          onPick={(temp) => setUi({ units: { ...data.ui.units, temp } })}
        />
        <Seg
          label="Altura e cintura"
          value={data.ui.units.length}
          items={[
            { id: 'cm', label: 'cm' },
            { id: 'in', label: 'pol' },
          ]}
          onPick={(length) => setUi({ units: { ...data.ui.units, length } })}
        />
      </section>
    );
  }

  if (page === 'semana') {
    body = (
      <section className="card">
        <Seg
          label="A semana começa em"
          value={data.ui.weekStart}
          items={[
            { id: 0, label: 'Dom' },
            { id: 1, label: 'Seg' },
          ]}
          onPick={(weekStart) => setUi({ weekStart })}
        />
      </section>
    );
  }

  if (page === 'backup') {
    body = (
      <>
        <section className="card">
          <p className="muted small">Inclui todos os perfis. Se você limpar os dados do navegador, o histórico some, então exporte de vez em quando.</p>
          <div className="actions">
            <button className="btn small" onClick={() => downloadBackup(data)}>
              Exportar
            </button>
            <button className="btn ghost small" onClick={copyBackup}>
              Copiar backup
            </button>
            <button className="btn ghost small" onClick={() => fileRef.current?.click()}>
              Importar
            </button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
          {note}
        </section>
        <section className="card">
          <h3>Apagar registros</h3>
          <p className="muted small">Apaga os registros do perfil “{profile.name}”.</p>
          <Confirm label="Apagar registros deste perfil" confirmLabel="Apagar de vez" onConfirm={() => onChange(updateActive(data, (p) => ({ ...p, entries: {} })))} />
        </section>
      </>
    );
  }

  if (page === 'sobre') {
    body = (
      <section className="card">
        <p>Sem anúncios, sem conta e sem rastreamento.</p>
        <p className="muted small">Todos os registros ficam apenas neste aparelho. Nada é enviado para servidores. Para levar os dados para outro aparelho, use Backup e dados.</p>
        <p className="muted small">As previsões são estimativas, não substituem orientação médica e não servem como método contraceptivo.</p>
      </section>
    );
  }

  return (
    <>
      <div className="subhead">
        <button className="icon-btn" aria-label="Voltar para Ajustes" onClick={() => go('menu')}>
          <Icon name="back" size={20} />
        </button>
        <h2>{TITLES[page]}</h2>
      </div>
      {body}
    </>
  );
}
