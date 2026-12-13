import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, ShieldAlert, XCircle } from 'lucide-react';
import { checkAll, checkModel, effSens, SENS_HELP, SENS_LABEL, STATUS_LABEL, type Fit, type ModelCheck, type Status } from '../model/compliance';
import { STATUTORY, STATUTORY_INTRO } from '../model/content';
import { customised, healthChecks, type Check } from '../model/health';
import type { Metrics, RunResult } from '../model/engine';
import type { Inputs } from '../model/types';
import { Card } from './ui';

const TONE: Record<Status, string> = {
  ok: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  caution: 'border-amber-300 bg-amber-50 text-amber-900',
  excluded: 'border-red-300 bg-red-50 text-red-800',
};
export const FIT_CELL: Record<Fit, { sym: string; cls: string; label: string }> = {
  ok: { sym: '✓', cls: 'bg-emerald-50 text-emerald-700', label: 'Suitable' },
  caution: { sym: '!', cls: 'bg-amber-50 text-amber-800 font-bold', label: 'Use with care' },
  no: { sym: '✕', cls: 'bg-red-50 text-red-700 font-bold', label: 'Not advised' },
};

export const StatusChip: React.FC<{ status: Status }> = ({ status }) => (
  <span className={`chip ${TONE[status]}`}>{status === 'ok' ? <CheckCircle2 size={12} /> : status === 'caution' ? <AlertTriangle size={12} /> : <ShieldAlert size={12} />} {STATUS_LABEL[status]}</span>
);

/** Shown above the dashboard when the selected operating model is a problem for this scope. */
export const ComplianceBanner: React.FC<{ inputs: Inputs; cmp: Metrics[]; setInputs: (i: Inputs) => void }> = ({ inputs, cmp, setInputs }) => {
  const c = checkModel(inputs, inputs.model);
  if (c.status === 'ok') return null;
  const alt = cmp.filter((m) => m.dest === inputs.dest && !m.blocked && m.model !== inputs.model).sort((a, b) => b.score - a.score)[0];
  return (
    <div className={`flex flex-wrap items-start gap-3 rounded-xl border p-3 text-sm ${TONE[c.status]}`}>
      <ShieldAlert size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <b>{c.name}: {STATUS_LABEL[c.status].toLowerCase()} for this scope.</b> {c.summary}
        {c.status === 'excluded' && alt && <span> A better fit is <b>{alt.name}</b>.</span>}
      </div>
      {c.status === 'excluded' && alt && <button className="btn-ghost !py-1 text-xs" onClick={() => setInputs({ ...inputs, model: alt.model })}>Switch to {alt.name.split(' (')[0]}</button>}
    </div>
  );
};

export const CompliancePanel: React.FC<{ inputs: Inputs; setInputs: (i: Inputs) => void }> = ({ inputs, setInputs }) => {
  const checks = checkAll(inputs);
  const rows = inputs.funcs.map((f, i) => ({ f, i, sens: effSens(inputs, i) })).filter((x) => x.f.target > 0);
  const upd = (fn: (c: Inputs) => void): void => { const c = structuredClone(inputs); fn(c); setInputs(c); };
  const sel = checks[inputs.model - 1];
  return (
    <Card title="Compliance screen" sub="Which operating models a compliance team is likely to accept for this scope. It does not change any cost.">
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700">
        <label className="flex items-center gap-2"><input type="checkbox" checked={!!inputs.g.regulated} onChange={(e) => upd((c) => { c.g.regulated = e.target.checked ? 1 : 0; })} /> Regulated industry (banking, insurance, healthcare). Raises every function one sensitivity level.</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={!!inputs.g.screen} onChange={(e) => upd((c) => { c.g.screen = e.target.checked ? 1 : 0; })} /> Leave models that are not advised out of the recommendation</label>
      </div>
      <div className="scroll-thin overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr>
              <th className="th text-left">Function</th><th className="th">FTE</th><th className="th">Sensitivity</th>
              {inputs.models.map((m, i) => <th key={i} className={`th ${i + 1 === inputs.model ? '!bg-gold-500 !text-navy-950' : ''}`}>{m.name.split(' (')[0]}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ f, i, sens }) => (
              <tr key={f.id} className="border-b border-slate-100">
                <td className="whitespace-nowrap py-1 pr-2 font-medium">{f.name}</td>
                <td className="px-2 text-center">{Math.round(f.target * inputs.g.scale)}</td>
                <td className="px-2 text-center">
                  <select className="rounded border border-slate-300 bg-white px-1 py-0.5 text-xs" value={f.sens} title={SENS_HELP[sens]} onChange={(e) => upd((c) => { c.funcs[i].sens = Number(e.target.value); })}>
                    {[1, 2, 3].map((s) => <option key={s} value={s}>{SENS_LABEL[s]}</option>)}
                  </select>
                  {inputs.g.regulated ? <span className="ml-1 text-[10px] text-slate-400">→ {SENS_LABEL[sens]}</span> : null}
                </td>
                {checks.map((c, mi) => { const it = c.items.find((x) => x.id === f.id); const cell = FIT_CELL[it?.fit ?? 'ok']; return <td key={mi} title={it?.why || cell.label} className={`px-2 py-1 text-center ${cell.cls}`}>{cell.sym}</td>; })}
              </tr>
            ))}
            <tr>
              <td className="py-1.5 pr-2 font-bold text-navy-900" colSpan={3}>Overall for this scope</td>
              {checks.map((c, mi) => <td key={mi} className="px-1 py-1.5 text-center"><span className={`inline-block rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${TONE[c.status]}`}>{STATUS_LABEL[c.status]}</span></td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-slate-500">✓ suitable, ! use with care (contract safeguards, audit rights, exit plan), ✕ not advised. A model is left out when 15% or more of the FTE sit where it is not advised. Hover a cell for the reason.</p>
      {sel.status !== 'ok' && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-700"><b>{sel.name}.</b> {sel.summary}</p>}
      <details className="mt-2 text-xs text-slate-600">
        <summary className="cursor-pointer font-semibold text-slate-700">What the sensitivity levels mean</summary>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">{[1, 2, 3].map((s) => <li key={s}><b>{SENS_LABEL[s]}.</b> {SENS_HELP[s]}</li>)}</ul>
        <p className="mt-1">This is a rule of thumb, not a legal opinion. Regulators, auditors and clients can be stricter or looser. Change a function's level if your compliance team says so.</p>
      </details>
    </Card>
  );
};

const ICON = { ok: <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" />, warn: <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" />, fail: <XCircle size={14} className="mt-0.5 shrink-0 text-red-600" /> };

export const HealthPanel: React.FC<{ inputs: Inputs; res: RunResult | null }> = ({ inputs, res }) => {
  const [open, setOpen] = useState(false);
  const checks: Check[] = healthChecks(inputs, res);
  const bad = checks.filter((c) => c.level !== 'ok');
  const custom = customised(inputs);
  const nCustom = custom.reduce((a, b) => a + b.n, 0);
  const worst = checks.some((c) => c.level === 'fail') ? 'fail' : bad.length ? 'warn' : 'ok';
  return (
    <div className={`rounded-xl border bg-white text-sm ${worst === 'fail' ? 'border-red-300' : worst === 'warn' ? 'border-amber-300' : 'border-slate-200'}`}>
      <button className="flex w-full items-center gap-2 px-3 py-2 text-left" onClick={() => setOpen(!open)}>
        {ICON[worst]}
        <span className="flex-1 text-xs font-semibold text-slate-700">
          Model checks: {bad.length === 0 ? 'all passed' : `${bad.length} to review`}
          <span className="ml-2 font-normal text-slate-400">{nCustom === 0 ? 'All assumptions are the shipped defaults' : `${nCustom} assumptions changed from the defaults`}</span>
        </span>
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>
      {open && (
        <div className="space-y-2 border-t border-slate-100 px-3 py-2">
          <ul className="space-y-1 text-xs text-slate-700">{checks.map((c, i) => <li key={i} className="flex gap-2">{ICON[c.level]}<span><b>{c.area}.</b> {c.msg}</span></li>)}</ul>
          {custom.length > 0 && <p className="text-[11px] text-slate-500">Changed from the defaults: {custom.map((x) => `${x.section} (${x.n})`).join(', ')}.</p>}
        </div>
      )}
    </div>
  );
};

/** Labour law, statutory and regulatory scope. Used in the Method tab and the page footer. */
export const StatutoryPanel: React.FC<{ inputs: Inputs; compact?: boolean }> = ({ inputs, compact }) => {
  const d = inputs.dests, o = inputs.origins;
  return (
    <div className="space-y-3 text-sm text-slate-700">
      <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{STATUTORY_INTRO}</p>
      {!compact && (
        <div className="rounded-lg border border-slate-200 p-3 text-xs">
          <div className="mb-1 font-bold text-navy-900">What the model does carry today (current assumptions)</div>
          <ul className="list-disc space-y-0.5 pl-5">
            <li>Benefits and statutory load: India {(d[0].benefits * 100).toFixed(0)}% of salary, UAE {(d[1].benefits * 100).toFixed(0)}%. Bonus: India {(d[0].bonus * 100).toFixed(0)}%, UAE {(d[1].bonus * 100).toFixed(0)}%.</li>
            <li>Attrition and recruiting: India {(d[0].attr * 100).toFixed(0)}% a year, UAE {(d[1].attr * 100).toFixed(0)}%. Onboarding and visa per hire: India ${d[0].onboard.toLocaleString()}, UAE ${d[1].onboard.toLocaleString()}.</li>
            <li>Entity and legal setup: India ${(d[0].entity / 1000).toFixed(0)}K, UAE ${(d[1].entity / 1000).toFixed(0)}K. Yearly audit and compliance: India ${(d[0].legal / 1000).toFixed(0)}K, UAE ${(d[1].legal / 1000).toFixed(0)}K.</li>
            <li>Severance onshore, in months of cost: {o.map((x) => `${x.name.split(' (')[0]} ${x.sevMonths}`).join(', ')}.</li>
          </ul>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {STATUTORY.map((b) => (
          <div key={b.title} className="rounded-lg border border-slate-200 p-3">
            <div className="text-sm font-bold text-navy-900">{b.title}</div>
            {!compact && <><div className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Approximated</div>
              <ul className="list-disc space-y-0.5 pl-5 text-xs">{b.approximated.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
            <div className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-red-700">Not modelled</div>
            <ul className="list-disc space-y-0.5 pl-5 text-xs">{b.notModelled.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>
        ))}
      </div>
    </div>
  );
};

interface EBState { err: Error | null }
export class ErrorBoundary extends React.Component<{ children: React.ReactNode; onReset: () => void }, EBState> {
  state: EBState = { err: null };
  static getDerivedStateFromError(err: Error): EBState { return { err }; }
  render(): React.ReactNode {
    if (!this.state.err) return this.props.children;
    return (
      <div className="mx-auto my-10 max-w-xl rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-900">
        <div className="text-base font-bold">Something in the inputs broke the model.</div>
        <p className="mt-1">{String(this.state.err.message).slice(0, 160)}</p>
        <p className="mt-2">Your data stays in this browser. Reset to the default inputs to carry on, then re-apply your changes one section at a time.</p>
        <button className="btn-primary mt-3" onClick={() => { this.setState({ err: null }); this.props.onReset(); }}>Reset to defaults</button>
      </div>
    );
  }
}
