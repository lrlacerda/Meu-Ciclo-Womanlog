import { useState } from 'react';
import { cycleList, cycleStats, getPeriodRuns, type Entries, type DayEntry, type PeriodRun } from '../cycle';
import { fmtShort } from '../format';
import { fmtNum, lengthFromCm, lengthLabel, tempFromC, tempLabel, weightFromKg, weightLabel, type Units } from '../units';

type Metric = 'cycles' | 'period' | 'weight' | 'temp' | 'waist' | 'bp';

const METRICS: { id: Metric; label: string }[] = [
  { id: 'cycles', label: 'Duração dos ciclos' },
  { id: 'period', label: 'Duração da menstruação' },
  { id: 'weight', label: 'Peso' },
  { id: 'temp', label: 'Temperatura' },
  { id: 'waist', label: 'Cintura' },
  { id: 'bp', label: 'Pressão arterial' },
];

interface Props {
  entries: Entries;
  today: string;
  units: Units;
  onOpenReport: () => void;
  onEditRun: (run: PeriodRun | null) => void;
}

const series = (entries: Entries, pick: (e: DayEntry) => number | undefined, conv: (v: number) => number) =>
  Object.values(entries)
    .map((e) => ({ x: e.date, y: pick(e) }))
    .filter((p): p is { x: string; y: number } => p.y !== undefined)
    .sort((a, b) => a.x.localeCompare(b.x))
    .slice(-60)
    .map((p) => ({ x: p.x, y: conv(p.y) }));

export function Stats({ entries, today, units, onOpenReport, onEditRun }: Props) {
  const [metric, setMetric] = useState<Metric>('cycles');
  const runs = getPeriodRuns(entries);
  const st = cycleStats(runs, today);
  const list = cycleList(runs);

  const counts = new Map<string, number>();
  for (const e of Object.values(entries)) for (const s of e.symptoms ?? []) counts.set(s, (counts.get(s) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const topMax = top[0]?.[1] ?? 1;

  const empty = <p className="muted">Sem dados suficientes ainda. Registre este item em pelo menos dois dias.</p>;
  let chart;
  if (metric === 'cycles') {
    const v = st.lengths.slice(-12);
    chart = v.length ? <BarChart values={v} avg={st.avgCycle} /> : <p className="muted">Registre pelo menos duas menstruações para ver os ciclos.</p>;
  } else if (metric === 'period') {
    const v = runs.slice(-12).map((r) => r.length);
    chart = v.length ? <BarChart values={v} avg={st.avgPeriod} /> : <p className="muted">Nenhuma menstruação registrada.</p>;
  } else if (metric === 'bp') {
    const sys = series(entries, (e) => e.sys, (v) => v);
    const dia = series(entries, (e) => e.dia, (v) => v);
    chart =
      sys.length < 2 ? (
        empty
      ) : (
        <>
          <p className="muted small">Sistólica (mmHg)</p>
          <LineChart points={sys} />
          <p className="muted small">Diastólica (mmHg)</p>
          <LineChart points={dia} />
        </>
      );
  } else {
    const conv = {
      weight: { pick: (e: DayEntry) => e.weight, f: (v: number) => weightFromKg(v, units.weight), u: weightLabel(units.weight) },
      temp: { pick: (e: DayEntry) => e.temp, f: (v: number) => tempFromC(v, units.temp), u: tempLabel(units.temp) },
      waist: { pick: (e: DayEntry) => e.waist, f: (v: number) => lengthFromCm(v, units.length), u: lengthLabel(units.length) },
    }[metric];
    const pts = series(entries, conv.pick, conv.f);
    chart =
      pts.length < 2 ? (
        empty
      ) : (
        <>
          <p className="muted small">Unidade: {conv.u}</p>
          <LineChart points={pts} />
        </>
      );
  }

  return (
    <>
      <section className="card stat-grid">
        <div>
          <span className="muted">Ciclo médio</span>
          <strong>{st.avgCycle ? `${st.avgCycle} dias` : '—'}</strong>
        </div>
        <div>
          <span className="muted">Menstruação média</span>
          <strong>{st.avgPeriod ? `${st.avgPeriod} dias` : '—'}</strong>
        </div>
        <div>
          <span className="muted">Regularidade</span>
          <strong>{st.regular === null ? '—' : st.regular ? 'Regular' : 'Irregular'}</strong>
        </div>
      </section>

      <section className="card">
        <label className="metric">
          Gráfico
          <select value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
            {METRICS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        {chart}
      </section>

      <section className="card">
        <h3>Ciclos</h3>
        {list.length === 0 ? (
          <p className="muted">Nenhum ciclo registrado ainda.</p>
        ) : (
          <ul className="cycles">
            {list.slice(0, 12).map((c) => (
              <li key={c.start}>
                <button className="row-btn" aria-label={`Editar menstruação de ${fmtShort(c.start)}`} onClick={() => onEditRun(runs.find((r) => r.start === c.start) ?? null)}>
                  <span>{fmtShort(c.start)}</span>
                  <b>{c.length ? `${c.length} dias` : 'em andamento'}</b>
                  <span className="muted">fluxo {c.periodLength} d ›</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <button className="btn ghost small" style={{ marginTop: '.7rem' }} onClick={() => onEditRun(null)}>
          Adicionar menstruação
        </button>
      </section>

      <section className="card">
        <h3>Sintomas mais frequentes</h3>
        {top.length === 0 ? (
          <p className="muted">Nenhum sintoma registrado ainda.</p>
        ) : (
          <ul className="bars">
            {top.map(([name, n]) => (
              <li key={name}>
                <span>{name}</span>
                <div className="bar">
                  <i style={{ width: `${(n / topMax) * 100}%` }} />
                </div>
                <b>{n}</b>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button className="btn ghost" onClick={onOpenReport}>
        Relatório para o médico
      </button>
    </>
  );
}

function BarChart({ values, avg }: { values: number[]; avg: number | null }) {
  const W = 320;
  const H = 140;
  const pad = 22;
  const max = Math.max(...values, avg ?? 0) + 4;
  const bw = (W - pad) / values.length;
  const y = (v: number) => H - 18 - (v / max) * (H - 36);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Gráfico de barras">
      {avg && <line x1={pad} x2={W} y1={y(avg)} y2={y(avg)} className="avg-line" />}
      {values.map((v, i) => (
        <g key={i}>
          <rect x={pad + i * bw + 3} y={y(v)} width={Math.max(4, bw - 6)} height={H - 18 - y(v)} rx="4" className="bar-rect" />
          <text x={pad + i * bw + bw / 2} y={y(v) - 4} textAnchor="middle" className="chart-t">
            {v}
          </text>
        </g>
      ))}
      <text x="0" y={H - 4} className="chart-t muted">
        mais antigo → mais recente
      </text>
    </svg>
  );
}

function LineChart({ points }: { points: { x: string; y: number }[] }) {
  const W = 320;
  const H = 150;
  const ys = points.map((p) => p.y);
  const min = Math.min(...ys) - 1;
  const max = Math.max(...ys) + 1;
  const px = (i: number) => 34 + (i / (points.length - 1)) * (W - 44);
  const py = (v: number) => H - 24 - ((v - min) / (max - min)) * (H - 44);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)},${py(p.y).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Gráfico de linha">
      <path d={d} className="line" fill="none" />
      {points.map((p, i) => (
        <circle key={p.x} cx={px(i)} cy={py(p.y)} r="3" className="pt" />
      ))}
      <text x="0" y={py(max) + 4} className="chart-t">
        {fmtNum(Math.round(max * 10) / 10)}
      </text>
      <text x="0" y={py(min) + 4} className="chart-t">
        {fmtNum(Math.round(min * 10) / 10)}
      </text>
      <text x="34" y={H - 4} className="chart-t">
        {fmtShort(points[0].x)}
      </text>
      <text x={W - 10} y={H - 4} textAnchor="end" className="chart-t">
        {fmtShort(points[points.length - 1].x)}
      </text>
    </svg>
  );
}
