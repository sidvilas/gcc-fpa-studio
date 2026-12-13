import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { Inputs } from '../model/types';
import type { ImportPlan, Level, RowPlan, TablePlan } from '../ingest/types';
import { resolve, rowFte, type Resolved } from '../ingest/resolve';

interface Props {
  plan: ImportPlan;
  base: Inputs;
  fileName: string;
  onApply: (r: Resolved) => void;
  onCancel: () => void;
}

const ICON: Record<Level, JSX.Element> = {
  error: <XCircle size={14} className="mt-0.5 shrink-0 text-red-600" />,
  warn: <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" />,
  info: <Info size={14} className="mt-0.5 shrink-0 text-slate-400" />,
};

export const ImportReview: React.FC<Props> = ({ plan: initial, base, fileName, onApply, onCancel }) => {
  const [plan, setPlan] = useState<ImportPlan>(initial);
  const res = useMemo(() => resolve(plan, base, fileName), [plan, base, fileName]);
  const used = plan.useTables.map((i) => plan.tables[i]).filter(Boolean);
  const first = used[0];

  const edit = (fn: (p: ImportPlan) => void): void => { const p = structuredClone(plan); fn(p); setPlan(p); };
  const editRow = (ti: number, ri: number, fn: (r: RowPlan) => void): void => edit((p) => fn(p.tables[ti].rows[ri]));
  const fteChoices = first ? first.cols.filter((c) => ['target', 'current', 'fte', 'total'].includes(c.role) && c.numeric > 0) : [];
  const locCols = first ? first.cols.filter((c) => c.role === 'locfte' && c.numeric > 0) : [];
  const hasSalary = used.some((t) => t.salCol !== null || t.costCol !== null);
  const allWarn = [...plan.warnings.filter((w) => w.level !== 'info' || true), ...res.warnings];
  const funcs = base.funcs;
  const errors = allWarn.filter((w) => w.level === 'error');

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onCancel}>
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 bg-navy-900 px-4 py-3 text-white">
          <div className="min-w-0">
            <div className="text-base font-bold">Check what was read</div>
            <div className="truncate text-xs text-slate-300">{plan.fileNames.join(', ')}</div>
          </div>
          <button onClick={onCancel} aria-label="Close"><X size={20} /></button>
        </div>

        <div className="scroll-thin flex-1 space-y-4 overflow-y-auto p-4 text-sm">
          <div className="flex flex-wrap gap-2">
            <span className="chip border-slate-300 bg-slate-50 text-slate-700"><b>{res.fte.toLocaleString()}</b> FTE</span>
            <span className="chip border-slate-300 bg-slate-50 text-slate-700"><b>{new Set(used.flatMap((t) => t.rows.filter((r) => r.included && r.fn).map((r) => r.fn))).size}</b> of 9 functions</span>
            {res.unmapped.length > 0 && <span className="chip border-amber-300 bg-amber-50 text-amber-800">{res.unmapped.length} rows not matched</span>}
            {errors.length === 0 ? <span className="chip border-emerald-300 bg-emerald-50 text-emerald-800"><CheckCircle2 size={12} /> Ready to apply</span> : <span className="chip border-red-300 bg-red-50 text-red-800">Needs attention</span>}
          </div>

          {plan.tables.length > 1 && (
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="mb-1 text-xs font-bold text-navy-900">Tables found. Tick the ones to use.</div>
              {plan.tables.map((t, i) => (
                <label key={t.id} className="flex items-start gap-2 py-0.5 text-xs text-slate-700">
                  <input type="checkbox" className="mt-0.5" checked={plan.useTables.includes(i)} onChange={(e) => edit((p) => { const s = new Set(p.useTables); if (e.target.checked) s.add(i); else if (s.size > 1) s.delete(i); p.useTables = Array.from(s).sort((a, b) => a - b); p.combine = p.useTables.length > 1; })} />
                  <span>{t.title} <span className="text-slate-400">({t.rows.filter((r) => r.included).length} rows used)</span></span>
                </label>
              ))}
              {plan.useTables.length > 1 && <p className="mt-1 text-[11px] text-slate-500">Ticked tables are added together. Untick any that repeat the same people.</p>}
            </div>
          )}

          {first && (fteChoices.length > 1 || locCols.length > 1) && (
            <label className="flex flex-wrap items-center gap-2 text-xs text-slate-600">Headcount column
              <select className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm" value={first.fteCols.join(',')} onChange={(e) => edit((p) => { p.tables[p.useTables[0]].fteCols = e.target.value.split(',').map(Number); })}>
                {fteChoices.map((c) => <option key={c.idx} value={c.idx}>{c.header || `Column ${c.idx + 1}`}</option>)}
                {locCols.length > 1 && <option value={locCols.map((c) => c.idx).join(',')}>Add the city columns together</option>}
              </select>
            </label>
          )}

          {used.map((t) => {
            const ti = plan.tables.indexOf(t);
            return (
              <div key={t.id} className="overflow-hidden rounded-lg border border-slate-200">
                <div className="bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">{t.title}</div>
                <div className="scroll-thin max-h-72 overflow-auto">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-white"><tr className="border-b border-slate-200 text-left text-slate-500"><th className="w-8 px-2 py-1"></th><th className="px-2 py-1">In the file</th><th className="px-2 py-1">Function</th><th className="px-2 py-1 text-right">FTE</th><th className="hidden px-2 py-1 sm:table-cell">Note</th></tr></thead>
                    <tbody>
                      {t.rows.map((r, ri) => {
                        const v = rowFte(t as TablePlan, r);
                        const dim = r.kind !== 'data' || !r.included;
                        return (
                          <tr key={r.id} className={`border-b border-slate-100 ${dim ? 'bg-slate-50 text-slate-400' : ''}`}>
                            <td className="px-2 py-1"><input type="checkbox" disabled={r.kind !== 'data'} checked={r.included && r.kind === 'data'} onChange={(e) => editRow(ti, ri, (x) => { x.included = e.target.checked; })} /></td>
                            <td className="max-w-[170px] truncate px-2 py-1" title={r.label}>{r.label}</td>
                            <td className="px-2 py-1">
                              <select disabled={r.kind !== 'data'} className="w-full max-w-[210px] rounded border border-slate-300 bg-white px-1 py-0.5 text-xs text-slate-800" value={r.fn ?? ''} onChange={(e) => editRow(ti, ri, (x) => { x.fn = e.target.value || null; x.included = !!e.target.value; x.conf = e.target.value ? 1 : 0; x.note = undefined; })}>
                                <option value="">Ignore this row</option>
                                {funcs.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                              </select>
                            </td>
                            <td className="px-2 py-1 text-right">
                              {r.kind === 'data'
                                ? <input type="number" min={0} className="w-16 rounded border border-slate-300 px-1 py-0.5 text-right text-xs text-slate-800" value={v === null ? '' : Math.round(v * 10) / 10} onChange={(e) => editRow(ti, ri, (x) => { x.fteOverride = e.target.value === '' ? null : Math.max(0, Number(e.target.value)); })} />
                                : <span>{v === null ? '' : Math.round(v)}</span>}
                            </td>
                            <td className="hidden px-2 py-1 sm:table-cell">{r.note ?? (r.fn && r.conf < 0.6 ? 'Low confidence. Please check.' : '')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}

          {plan.settings.length > 0 && (
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="mb-1 text-xs font-bold text-navy-900">Settings found in the file</div>
              {plan.settings.map((s, i) => (
                <label key={s.id} className="flex items-center gap-2 py-0.5 text-xs text-slate-700">
                  <input type="checkbox" checked={s.on} onChange={(e) => edit((p) => { p.settings[i].on = e.target.checked; })} /> {s.label}
                </label>
              ))}
            </div>
          )}
          {hasSalary && (
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={plan.useSalaries} onChange={(e) => edit((p) => { p.useSalaries = e.target.checked; })} /> Use the salary or cost figures in the file (kept only when they fall in a realistic range)
            </label>
          )}

          {allWarn.length > 0 && (
            <ul className="space-y-1 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
              {allWarn.map((w, i) => <li key={i} className="flex gap-2">{ICON[w.level]}<span>{w.msg}</span></li>)}
            </ul>
          )}
          {res.lines.length > 0 && (
            <div className="text-xs text-slate-500"><b className="text-slate-700">Will apply:</b> {res.lines.join(' · ')}</div>
          )}
          <p className="text-[11px] text-slate-400">The file is read in your browser and is not uploaded anywhere. Applying replaces the current scope and any settings ticked above.</p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-white px-4 py-3">
          <button className="btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="btn-primary disabled:opacity-40" disabled={!res.ok} onClick={() => onApply(res)}>Apply to the model</button>
        </div>
      </div>
    </div>
  );
};
