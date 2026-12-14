import React, { useDeferredValue, useMemo, useState } from 'react';
import { Building2, Settings2 } from 'lucide-react';
import { AssumptionDrawer } from './components/AssumptionDrawer';
import { CommandStudio } from './components/CommandStudio';
import { Assessment } from './components/Assessment';
import { Dashboard } from './components/Dashboard';
import { ErrorBoundary, StatutoryPanel } from './components/Checks';
import { ExportBar } from './components/ExportBar';
import { CcyCtx, RATES, Seg } from './components/ui';
import { compareAll, run } from './model/engine';
import { defaultInputs } from './model/library';
import type { Inputs } from './model/types';

function Studio(): JSX.Element {
  const [inputs, setInputs] = useState<Inputs>(() => defaultInputs());
  const [open, setOpen] = useState(false);
  const [ccy, setCcy] = useState('USD');
  const [view, setView] = useState<'cost' | 'assess'>('cost');
  const d = useDeferredValue(inputs);
  const res = useMemo(() => run(d), [d]);
  const cmp = useMemo(() => compareAll(d), [d]);
  const upd = (fn: (c: Inputs) => void): void => { const c = structuredClone(inputs); fn(c); setInputs(c); };
  const cities = inputs.cities.slice((inputs.dest - 1) * 7, inputs.dest * 7);
  const stale = d !== inputs;

  return (
    <CcyCtx.Provider value={ccy}>
      <div className="min-h-full">
        <header className="sticky top-0 z-30 bg-navy-900 text-white shadow">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-gold-500 p-2 text-navy-950"><Building2 size={20} /></div>
              <div>
                <h1 className="text-lg font-extrabold leading-tight">GCC FP&A Studio</h1>
                <p className="text-xs text-slate-300">Cost anatomy and financial planning for Global Capability Centers and shared services, India and UAE</p>
              </div>
            </div>
            <ExportBar inputs={inputs} />
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-4 px-4 py-4">
          <CommandStudio inputs={inputs} setInputs={setInputs} />

          <div className="card flex flex-wrap items-center gap-x-5 gap-y-2 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">Destination
              <Seg options={[{ id: 1, label: 'India' }, { id: 2, label: 'UAE' }]} value={inputs.dest} onChange={(v) => upd((c) => { c.dest = v as number; })} small /></div>
            <label className="flex min-w-0 max-w-full items-center gap-2 text-xs font-semibold text-slate-500">City or zone
              <select className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm font-normal text-slate-800" value={inputs.picks[inputs.dest - 1].c1} onChange={(e) => upd((c) => { c.picks[c.dest - 1].c1 = Number(e.target.value); })}>
                {cities.map((c, i) => <option key={i} value={i + 1}>{c.name}</option>)}
              </select></label>
            <label className="flex min-w-0 max-w-full items-center gap-2 text-xs font-semibold text-slate-500">Operating model
              <select className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm font-normal text-slate-800" value={inputs.model} onChange={(e) => upd((c) => { c.model = Number(e.target.value); })}>
                {inputs.models.map((m, i) => <option key={i} value={i + 1}>{m.name}</option>)}
              </select></label>
            <label className="flex min-w-0 max-w-full items-center gap-2 text-xs font-semibold text-slate-500">Work sits today in
              <select className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm font-normal text-slate-800" value={inputs.origin} onChange={(e) => upd((c) => { c.origin = Number(e.target.value); })}>
                {inputs.origins.map((o, i) => <option key={i} value={i + 1}>{o.name}</option>)}
              </select></label>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">Scenario
              <Seg options={inputs.scenarios.map((s, i) => ({ id: i + 1, label: s.name }))} value={inputs.scenario} onChange={(v) => upd((c) => { c.scenario = v as number; })} small /></div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">Currency
              <select className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm font-normal text-slate-800" value={ccy} onChange={(e) => setCcy(e.target.value)}>
                {Object.keys(RATES).map((k) => <option key={k}>{k}</option>)}
              </select></div>
            <button className="btn-primary ml-auto !py-1.5" onClick={() => setOpen(true)}><Settings2 size={16} /> Assumptions</button>
          </div>

          <div className="print:hidden"><Seg options={[{ id: 'cost', label: 'Cost model and business case' }, { id: 'assess', label: 'Setup assessment: should we, where, how' }]} value={view} onChange={setView as never} /></div>

          <div className={stale ? 'opacity-60 transition' : 'transition'}>
            {view === 'cost' ? <Dashboard inputs={d} res={res} cmp={cmp} setInputs={setInputs} /> : <Assessment inputs={d} />}
          </div>
        </main>

        <footer className="mx-auto max-w-7xl space-y-2 px-4 pb-10 text-xs text-slate-500">
          <details className="rounded-xl border border-slate-200 bg-white p-3">
            <summary className="cursor-pointer text-sm font-semibold text-navy-900">What this model does not take into account: labour law, statutory costs and regulation</summary>
            <div className="mt-3"><StatutoryPanel inputs={inputs} compact /></div>
          </details>
          <p className="text-slate-400">GCC FP&A Studio runs entirely in your browser. No data is sent anywhere. Figures are indicative planning estimates, not legal, tax or financial advice.</p>
        </footer>
        <AssumptionDrawer inputs={inputs} setInputs={setInputs} open={open} onClose={() => setOpen(false)} />
      </div>
    </CcyCtx.Provider>
  );
}

export default function App(): JSX.Element {
  const [key, setKey] = useState(0);
  return <ErrorBoundary key={key} onReset={() => setKey((k) => k + 1)}><Studio /></ErrorBoundary>;
}
