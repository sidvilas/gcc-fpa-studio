import React, { useState } from 'react';
import { X } from 'lucide-react';
import { CITY_COLS, DEST_COLS, FUNC_COLS, GLOBAL_SPECS, LEVER_LABELS, MODEL_COLS, ORIGIN_COLS, SCEN_COLS, defaultInputs, type ColSpec } from '../model/library';
import type { Inputs } from '../model/types';
import { NumField } from './NumField';
import { SENS_HELP, SENS_LABEL } from '../model/compliance';

interface Props { inputs: Inputs; setInputs: (i: Inputs) => void; open: boolean; onClose: () => void }

type ArrKey = 'funcs' | 'dests' | 'cities' | 'origins' | 'models' | 'scenarios';

const GridEditor: React.FC<{ inputs: Inputs; setInputs: (i: Inputs) => void; arr: ArrKey; cols: ColSpec[]; transpose?: boolean }> = ({ inputs, setInputs, arr, cols, transpose }) => {
  const rows = inputs[arr] as unknown as Record<string, number | string>[];
  const set = (ri: number, k: string, v: number | string): void => {
    const c = structuredClone(inputs);
    (c[arr] as unknown as Record<string, number | string>[])[ri][k] = v;
    setInputs(c);
  };
  const cell = (ri: number, c: ColSpec): React.ReactNode =>
    c.fmt === 'text'
      ? <input className="w-44 rounded border border-slate-300 px-1.5 py-0.5 text-xs" value={String(rows[ri][c.k])} onChange={(e) => set(ri, c.k, e.target.value)} />
      : <NumField value={Number(rows[ri][c.k])} fmt={c.fmt} onChange={(v) => set(ri, c.k, v)} />;
  if (transpose) {
    const nameCol = cols.find((c) => c.k === 'name');
    return (
      <div className="scroll-thin overflow-x-auto">
        <table className="text-xs">
          <thead><tr><th className="th text-left">Item</th>{rows.map((r, i) => <th key={i} className="th whitespace-nowrap text-left">{String(nameCol ? r.name : r.id ?? i + 1).slice(0, 26)}</th>)}</tr></thead>
          <tbody>
            {cols.filter((c) => c.k !== 'name').map((c) => (
              <tr key={c.k} className="border-b border-slate-100"><td className="whitespace-nowrap py-1 pr-3 text-slate-700">{c.label}</td>{rows.map((_, ri) => <td key={ri} className="px-1 py-0.5">{cell(ri, c)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className="scroll-thin overflow-x-auto">
      <table className="text-xs">
        <thead><tr>{cols.map((c) => <th key={c.k} className="th whitespace-nowrap text-left">{c.label}</th>)}</tr></thead>
        <tbody>{rows.map((_, ri) => <tr key={ri} className="border-b border-slate-100">{cols.map((c) => <td key={c.k} className="px-1 py-0.5">{cell(ri, c)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
};

const Section: React.FC<{ title: string; hint?: string; children: React.ReactNode; open?: boolean }> = ({ title, hint, children, open }) => {
  const [o, setO] = useState(!!open);
  return (
    <div className="border-b border-slate-200">
      <button onClick={() => setO(!o)} className="flex w-full items-center justify-between px-4 py-3 text-left">
        <span><span className="text-sm font-bold text-navy-900">{title}</span>{hint && <span className="ml-2 text-xs text-slate-500">{hint}</span>}</span>
        <span className="text-slate-400">{o ? '−' : '+'}</span>
      </button>
      {o && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
};

export const AssumptionDrawer: React.FC<Props> = ({ inputs, setInputs, open, onClose }) => {
  if (!open) return null;
  const upd = (fn: (c: Inputs) => void): void => { const c = structuredClone(inputs); fn(c); setInputs(c); };
  const lib = (d: number): string[] => inputs.cities.slice((d - 1) * 7, d * 7).map((c) => c.name);
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/40" onClick={onClose}>
      <div className="flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between bg-navy-900 px-4 py-3 text-white">
          <div><div className="text-base font-bold">Assumptions</div><div className="text-xs text-slate-300">Blue numbers are inputs. Everything recalculates as you type.</div></div>
          <div className="flex items-center gap-2">
            <button className="btn-ghost !py-1 text-xs" onClick={() => { if (confirm('Reset every assumption to the defaults?')) setInputs(defaultInputs()); }}>Reset all</button>
            <button onClick={onClose} aria-label="Close"><X size={20} /></button>
          </div>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto">
          <Section title="Scope: what moves" hint="headcount and ramp by function" open>
            <div className="scroll-thin overflow-x-auto">
              <table className="text-xs">
                <thead><tr><th className="th text-left">Function</th><th className="th">Target FTE</th>{[1, 2, 3, 4, 5, 6].map((y) => <th key={y} className="th">Ramp Y{y}</th>)}</tr></thead>
                <tbody>
                  {inputs.funcs.map((f, i) => (
                    <tr key={f.id} className="border-b border-slate-100">
                      <td className="whitespace-nowrap py-1 pr-2 font-medium">{f.name}</td>
                      <td className="px-1"><NumField value={f.target} fmt="int" onChange={(v) => upd((c) => { c.funcs[i].target = Math.max(0, v); })} /></td>
                      {[0, 1, 2, 3, 4, 5].map((y) => <td key={y} className="px-1"><NumField w="w-14" value={f.ramp[y]} fmt="pct" onChange={(v) => upd((c) => { c.funcs[i].ramp[y] = v; for (let k = y + 1; k < 10; k++) if (c.funcs[i].ramp[k] < v) c.funcs[i].ramp[k] = v; })} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-slate-500">Ramp is the share of the target reached by the end of each year. Later years carry forward.</p>
          </Section>
          <Section title="Compliance sensitivity" hint="which operating models are acceptable for each function">
            <label className="mb-2 flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" checked={!!inputs.g.regulated} onChange={(e) => upd((c) => { c.g.regulated = e.target.checked ? 1 : 0; })} /> Regulated industry (banking, insurance, healthcare): raises every function one level</label>
            <label className="mb-2 flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" checked={!!inputs.g.screen} onChange={(e) => upd((c) => { c.g.screen = e.target.checked ? 1 : 0; })} /> Leave models that are not advised out of the recommendation</label>
            <div className="grid gap-1 md:grid-cols-2">
              {inputs.funcs.map((f, i) => (
                <label key={f.id} className="flex items-center justify-between gap-2 rounded border border-slate-100 px-2 py-1 text-xs"><span className="font-medium text-slate-800">{f.name}</span>
                  <select className="rounded border border-slate-300 bg-white px-1 py-0.5" value={f.sens} title={SENS_HELP[f.sens]} onChange={(e) => upd((c) => { c.funcs[i].sens = Number(e.target.value); })}>{[1, 2, 3].map((s) => <option key={s} value={s}>{SENS_LABEL[s]}</option>)}</select></label>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">See the Operating models tab for the full matrix and the reasons.</p>
          </Section>
          <Section title="Selections" hint="where the work sits today, model, scenario">
            <div className="grid gap-3 text-sm md:grid-cols-2">
              <label className="block"><span className="text-xs text-slate-500">Name of the case</span><input className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1" value={inputs.name} onChange={(e) => upd((c) => { c.name = e.target.value; })} /></label>
              <label className="block"><span className="text-xs text-slate-500">Where the work sits today</span><select className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1" value={inputs.origin} onChange={(e) => upd((c) => { c.origin = Number(e.target.value); })}>{inputs.origins.map((o, i) => <option key={i} value={i + 1}>{o.name}</option>)}</select></label>
              {[1, 2].map((d) => (
                <div key={d} className="rounded-lg border border-slate-200 p-2">
                  <div className="mb-1 text-xs font-bold text-navy-900">{inputs.dests[d - 1].name} locations</div>
                  <label className="block text-xs text-slate-500">Primary<select className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-sm" value={inputs.picks[d - 1].c1} onChange={(e) => upd((c) => { c.picks[d - 1].c1 = Number(e.target.value); })}>{lib(d).map((n, i) => <option key={i} value={i + 1}>{n}</option>)}</select></label>
                  <label className="mt-1 block text-xs text-slate-500">Second location (optional)<select className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-sm" value={inputs.picks[d - 1].c2} onChange={(e) => upd((c) => { c.picks[d - 1].c2 = Number(e.target.value); })}><option value={0}>None</option>{lib(d).map((n, i) => <option key={i} value={i + 1}>{n}</option>)}</select></label>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">Share of FTE in second location <NumField w="w-14" value={inputs.picks[d - 1].share} fmt="pct" onChange={(v) => upd((c) => { c.picks[d - 1].share = Math.min(1, Math.max(0, v)); })} /></div>
                </div>
              ))}
            </div>
          </Section>
          <Section title="Global assumptions" hint="discount rate, contingency, onshore exit">
            <div className="grid gap-2 md:grid-cols-2">
              {GLOBAL_SPECS.map((s) => (
                <label key={s.k} className="flex items-center justify-between gap-2 rounded border border-slate-100 px-2 py-1 text-xs">
                  <span><span className="font-medium text-slate-800">{s.label}</span><span className="block text-[10px] text-slate-400">{s.note}</span></span>
                  <NumField value={inputs.g[s.k]} fmt={s.fmt} onChange={(v) => upd((c) => { c.g[s.k] = v; })} />
                </label>
              ))}
            </div>
          </Section>
          <Section title="Optimisation levers" hint="share by year, Y1 to Y10">
            <div className="scroll-thin overflow-x-auto">
              <table className="text-xs">
                <thead><tr><th className="th text-left">Lever</th>{Array.from({ length: 10 }, (_, y) => <th key={y} className="th">Y{y + 1}</th>)}</tr></thead>
                <tbody>
                  {LEVER_LABELS.map((l) => (
                    <tr key={l.k} className="border-b border-slate-100">
                      <td className="max-w-[200px] py-1 pr-2">{l.label}</td>
                      {inputs.levers[l.k].map((v, y) => <td key={y} className="px-0.5"><NumField w="w-12" value={v} fmt="pct" onChange={(nv) => upd((c) => { c.levers[l.k][y] = nv; })} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">Cost of the lower-cost location vs the main city <NumField w="w-14" value={inputs.levers.tier2Idx} fmt="x" onChange={(v) => upd((c) => { c.levers.tier2Idx = v; })} /></div>
          </Section>
          <Section title="Operating models" hint="the seven models, editable"><GridEditor inputs={inputs} setInputs={setInputs} arr="models" cols={MODEL_COLS} transpose /></Section>
          <Section title="Destination cost library" hint="India and UAE, every cost item"><GridEditor inputs={inputs} setInputs={setInputs} arr="dests" cols={DEST_COLS} transpose /></Section>
          <Section title="Cities and zones" hint="rent, salary index, tax, talent"><GridEditor inputs={inputs} setInputs={setInputs} arr="cities" cols={CITY_COLS} /></Section>
          <Section title="Salary levels by function" hint="India, UAE and onshore reference"><GridEditor inputs={inputs} setInputs={setInputs} arr="funcs" cols={FUNC_COLS.filter((c) => c.k !== 'target')} /></Section>
          <Section title="Where the work sits today" hint="onshore cost base"><GridEditor inputs={inputs} setInputs={setInputs} arr="origins" cols={ORIGIN_COLS} transpose /></Section>
          <Section title="Scenarios" hint="Bear, Base, Bull"><GridEditor inputs={inputs} setInputs={setInputs} arr="scenarios" cols={SCEN_COLS} transpose /></Section>
        </div>
      </div>
    </div>
  );
};
