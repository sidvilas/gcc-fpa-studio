import React, { createContext, useContext } from 'react';

export const RATES: Record<string, number> = { USD: 1, INR: 88, AED: 3.6725, GBP: 0.76, EUR: 0.88 };
export const SYMBOL: Record<string, string> = { USD: '$', INR: '₹', AED: 'AED ', GBP: '£', EUR: '€' };
export const CcyCtx = createContext<string>('USD');
export const useCcy = (): string => useContext(CcyCtx);

export function money(v: number, ccy = 'USD', digits = 1): string {
  const x = v * (RATES[ccy] ?? 1);
  const a = Math.abs(x);
  const s = a >= 1e9 ? (a / 1e9).toFixed(digits) + 'B' : a >= 1e6 ? (a / 1e6).toFixed(digits) + 'M' : a >= 1e3 ? (a / 1e3).toFixed(0) + 'K' : a.toFixed(0);
  return (x < 0 ? '-' : '') + (SYMBOL[ccy] ?? '$') + s;
}
export const useMoney = (): ((v: number, d?: number) => string) => {
  const c = useCcy();
  return (v: number, d = 1) => money(v, c, d);
};
export const pct = (v: number, d = 0): string => (v * 100).toFixed(d) + '%';
export const num = (v: number, d = 0): string => v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
export const payback = (p: number): string => (p >= 99 ? '>10 yrs' : p <= 0 ? 'Immediate' : p.toFixed(1) + ' yrs');

export const Card: React.FC<{ title?: string; sub?: string; right?: React.ReactNode; className?: string; children: React.ReactNode }> = ({ title, sub, right, className = '', children }) => (
  <section className={`card p-4 ${className}`}>
    {(title || right) && (
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          {title && <h3 className="text-sm font-bold text-navy-900">{title}</h3>}
          {sub && <p className="text-xs text-slate-500">{sub}</p>}
        </div>
        {right}
      </div>
    )}
    {children}
  </section>
);

export const Kpi: React.FC<{ label: string; value: string; sub?: string; tone?: 'good' | 'bad' | 'plain' }> = ({ label, value, sub, tone = 'plain' }) => (
  <div className="card p-3">
    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
    <div className={`mt-1 text-xl font-extrabold ${tone === 'good' ? 'text-emerald-700' : tone === 'bad' ? 'text-red-600' : 'text-navy-900'}`}>{value}</div>
    {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
  </div>
);

export const Tabs: React.FC<{ tabs: { id: string; label: string }[]; value: string; onChange: (id: string) => void }> = ({ tabs, value, onChange }) => (
  <div className="scroll-thin flex gap-1 overflow-x-auto border-b border-slate-200">
    {tabs.map((t) => (
      <button key={t.id} onClick={() => onChange(t.id)}
        className={`whitespace-nowrap px-3 py-2 text-sm font-semibold transition ${value === t.id ? 'border-b-2 border-gold-500 text-navy-900' : 'text-slate-500 hover:text-navy-900'}`}>
        {t.label}
      </button>
    ))}
  </div>
);

export const Seg: React.FC<{ options: { id: string | number; label: string }[]; value: string | number; onChange: (v: never) => void; small?: boolean }> = ({ options, value, onChange, small }) => (
  <div className="inline-flex overflow-hidden rounded-lg border border-slate-300 bg-white">
    {options.map((o) => (
      <button key={o.id} onClick={() => (onChange as (v: string | number) => void)(o.id)}
        className={`${small ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'} font-semibold transition ${value === o.id ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
        {o.label}
      </button>
    ))}
  </div>
);

export const Heat: React.FC<{ xs: string[]; ys: string[]; v: number[][]; xLabel: string; yLabel: string; fmt: (v: number) => string }> = ({ xs, ys, v, xLabel, yLabel, fmt }) => {
  const all = v.flat();
  const lo = Math.min(...all), hi = Math.max(...all);
  const color = (x: number): string => {
    const mid = 0;
    if (x >= mid) { const t = hi > mid ? (x - mid) / (hi - mid) : 0; return `rgba(5,150,105,${0.1 + 0.55 * t})`; }
    const t = lo < mid ? (x - mid) / (lo - mid) : 0;
    return `rgba(220,38,38,${0.1 + 0.55 * t})`;
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr><th className="p-1 text-left text-slate-500">{yLabel} \ {xLabel}</th>{xs.map((x) => <th key={x} className="p-1 text-center font-semibold text-navy-900">{x}</th>)}</tr>
        </thead>
        <tbody>
          {v.map((row, i) => (
            <tr key={ys[i]}>
              <td className="p-1 font-semibold text-navy-900">{ys[i]}</td>
              {row.map((c, j) => <td key={j} className="p-2 text-center font-medium" style={{ background: color(c) }}>{fmt(c)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const Table: React.FC<{ head: string[]; rows: (string | number | React.ReactNode)[][]; align?: ('l' | 'r')[]; boldLast?: boolean; dense?: boolean }> = ({ head, rows, align, boldLast, dense }) => (
  <div className="scroll-thin overflow-x-auto">
    <table className="w-full text-sm">
      <thead>
        <tr>{head.map((h, i) => <th key={i} className={`th ${i === 0 ? 'text-left' : 'text-right'}`}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={`border-b border-slate-100 ${boldLast && i === rows.length - 1 ? 'bg-slate-50 font-bold' : ''}`}>
            {r.map((c, j) => <td key={j} className={`${dense ? 'px-2 py-1' : 'px-3 py-1.5'} ${(align?.[j] ?? (j === 0 ? 'l' : 'r')) === 'l' ? 'text-left' : 'text-right'} ${j === 0 ? 'font-medium text-slate-800' : 'text-slate-700'}`}>{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
