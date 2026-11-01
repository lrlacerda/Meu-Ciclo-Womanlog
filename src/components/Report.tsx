import { useState } from 'react';
import { todayISO, type Entries } from '../cycle';
import { buildReport, reportText } from '../report';
import { fmtNum, weightFromKg, weightLabel, type Units } from '../units';

interface Props {
  entries: Entries;
  name: string;
  units: Units;
  onClose: () => void;
}

const br = (iso: string) => iso.split('-').reverse().join('/');

export function Report({ entries, name, units, onClose }: Props) {
  const [to, setTo] = useState(todayISO());
  const [msg, setMsg] = useState('');
  const r = buildReport(entries, to || todayISO());
  const w = (kg: number) => `${fmtNum(weightFromKg(kg, units.weight))} ${weightLabel(units.weight)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reportText(r, name, units));
      setMsg('Resumo copiado.');
    } catch {
      setMsg('Não consegui copiar neste navegador.');
    }
  };

  const print = () => {
    try {
      window.print();
    } catch {
      setMsg('Impressão indisponível aqui. Use “Copiar resumo”.');
    }
  };

  return (
    <div className="report-view" role="dialog" aria-modal="true" aria-label="Relatório para o médico">
      <div className="report-inner">
        <header className="sheet-head no-print">
          <h2>Relatório para o médico</h2>
          <button className="btn small" onClick={onClose}>
            Fechar
          </button>
        </header>

        <label className="no-print">
          Últimos 12 meses até
          <input type="date" value={to} max={todayISO()} onChange={(e) => setTo(e.target.value)} />
        </label>

        <h1 className="print-title">Relatório de ciclo – {name}</h1>
        <p className="muted">
          Período: {br(r.from)} a {br(r.to)} · {r.daysLogged} dias com registro
        </p>

        <table className="rtable">
          <tbody>
            <tr>
              <th>Ciclo médio</th>
              <td>
                {r.avgCycle ? `${r.avgCycle} dias` : '—'}
                {r.minCycle && r.maxCycle ? ` (de ${r.minCycle} a ${r.maxCycle})` : ''}
              </td>
            </tr>
            <tr>
              <th>Menstruação média</th>
              <td>{r.avgPeriod ? `${r.avgPeriod} dias` : '—'}</td>
            </tr>
            <tr>
              <th>Regularidade</th>
              <td>{r.regular === null ? 'Poucos dados' : r.regular ? 'Regular' : 'Irregular'}</td>
            </tr>
            {r.weight && (
              <tr>
                <th>Peso</th>
                <td>
                  {w(r.weight.first)} → {w(r.weight.last)} (mín. {w(r.weight.min)}, máx. {w(r.weight.max)})
                </td>
              </tr>
            )}
            {r.bp && (
              <tr>
                <th>Pressão média</th>
                <td>
                  {r.bp.sys}/{r.bp.dia} mmHg ({r.bp.n} {r.bp.n === 1 ? 'medida' : 'medidas'})
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <h3>Menstruações</h3>
        {r.cycles.length === 0 ? (
          <p className="muted">Nenhuma registrada no período.</p>
        ) : (
          <table className="rtable">
            <thead>
              <tr>
                <th>Início</th>
                <th>Ciclo</th>
                <th>Fluxo</th>
              </tr>
            </thead>
            <tbody>
              {r.cycles.map((c) => (
                <tr key={c.start}>
                  <td>{br(c.start)}</td>
                  <td>{c.length ? `${c.length} dias` : 'em andamento'}</td>
                  <td>{c.periodLength} dias</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {r.topSymptoms.length > 0 && (
          <>
            <h3>Sintomas mais frequentes</h3>
            <p>{r.topSymptoms.map(([s, n]) => `${s} (${n})`).join(', ')}</p>
          </>
        )}

        {r.appointments.length > 0 && (
          <>
            <h3>Consultas</h3>
            <ul>
              {r.appointments.map((a) => (
                <li key={a.date}>
                  {br(a.date)}: {a.text}
                </li>
              ))}
            </ul>
          </>
        )}

        <p className="muted small">Gerado pelo app Meu Ciclo. Estimativas de ciclo não substituem avaliação médica.</p>

        <div className="actions no-print">
          <button className="btn" onClick={print}>
            Imprimir ou salvar PDF
          </button>
          <button className="btn ghost" onClick={copy}>
            Copiar resumo
          </button>
        </div>
        {msg && (
          <p className="note no-print" role="status">
            {msg}
          </p>
        )}
      </div>
    </div>
  );
}
