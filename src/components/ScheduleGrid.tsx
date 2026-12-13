import React from 'react';
import type { RunResult } from '../model/engine';
import { YC } from '../model/spec';
import { Card, useMoney } from './ui';

export const ScheduleGrid: React.FC<{ res: RunResult }> = ({ res }) => {
  const M = useMoney();
  const sh = res.built.book.Model;
  const maxRow = Math.max(...Object.values(res.built.rowOf)) + 1;
  const rows: React.ReactNode[] = [];
  for (let r = 3; r <= maxRow; r++) {
    const a = sh.cells.get(`A${r}`);
    if (!a) continue;
    if (a.st === 'sec') {
      rows.push(<tr key={r}><td colSpan={12} className="bg-navy-900 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">{String(a.v)}</td></tr>);
      continue;
    }
    const fmt = sh.cells.get(`${YC(1)}${r}`)?.fmt ?? sh.cells.get(`${YC(0)}${r}`)?.fmt ?? 'num';
    rows.push(
      <tr key={r} className={`border-b border-slate-100 ${a.st === 'tot' ? 'bg-slate-50 font-bold' : ''}`}>
        <td className="sticky left-0 whitespace-nowrap bg-inherit px-3 py-1 text-slate-800">{String(a.v)}</td>
        {Array.from({ length: 11 }, (_, y) => {
          const has = sh.cells.has(`${YC(y)}${r}`);
          const v = has ? res.ev.num('Model', `${YC(y)}${r}`) : null;
          const txt = v === null ? '' : fmt === 'usd' ? M(v, 2) : fmt === 'pct' ? (v * 100).toFixed(1) + '%' : fmt === 'x' ? v.toFixed(2) : fmt === 'x4' ? v.toFixed(3) : fmt === 'fte' ? Math.round(v).toLocaleString() : fmt === 'int' ? String(v) : v.toFixed(2);
          return <td key={y} className="whitespace-nowrap px-2 py-1 text-right tabular-nums text-slate-700">{txt}</td>;
        })}
      </tr>,
    );
  }
  return (
    <Card title="Full schedule" sub="Every line of the model, year 0 to year 10. The Excel file holds the same lines as live formulas.">
      <div className="scroll-thin max-h-[70vh] overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 z-10"><tr><th className="th sticky left-0 text-left">Line</th>{Array.from({ length: 11 }, (_, y) => <th key={y} className="th text-right">Y{y}</th>)}</tr></thead>
          <tbody>{rows}</tbody>
        </table>
      </div>
    </Card>
  );
};
