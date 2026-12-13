import type { RunResult } from './engine';
import { defaultInputs } from './library';
import type { Inputs } from './types';

export type CheckLevel = 'ok' | 'warn' | 'fail';
export interface Check { level: CheckLevel; area: string; msg: string }

const nonFinite = (o: unknown, path = ''): string[] => {
  if (typeof o === 'number') return Number.isFinite(o) ? [] : [path];
  if (Array.isArray(o)) return o.flatMap((v, i) => nonFinite(v, `${path}[${i}]`));
  if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => nonFinite(v, path ? `${path}.${k}` : k));
  return [];
};

/** Reasonableness checks on what the user entered and on what the model produced. */
export function healthChecks(inp: Inputs, r: RunResult | null): Check[] {
  const out: Check[] = [];
  const add = (level: CheckLevel, area: string, msg: string): void => { out.push({ level, area, msg }); };
  const bad = nonFinite(inp);
  if (bad.length) add('fail', 'Inputs', `${bad.length} input${bad.length > 1 ? 's are' : ' is'} not a number (${bad.slice(0, 3).join(', ')}). Results cannot be trusted until they are fixed.`);
  const fte = inp.funcs.reduce((a, f) => a + Math.max(0, f.target), 0) * inp.g.scale;
  if (!(fte > 0)) add('fail', 'Scope', 'No headcount is set. Add FTE for at least one function.');
  else if (fte < 20) add('warn', 'Scope', `Only ${Math.round(fte)} FTE. At this size fixed costs (leadership, entity, audit) dominate and the case is unlikely to pay back.`);
  else if (fte > 10000) add('warn', 'Scope', `${Math.round(fte).toLocaleString()} FTE is beyond the range the cost library was built for (about 20 to 10,000). Treat the result as rough.`);
  else add('ok', 'Scope', `${Math.round(fte).toLocaleString()} FTE across ${inp.funcs.filter((f) => f.target > 0).length} functions.`);
  const badSal = inp.funcs.filter((f) => f.target > 0 && !(f.salIN > 0 && f.salAE > 0 && f.salUS > 0));
  if (badSal.length) add('fail', 'Salaries', `Salary is zero or missing for ${badSal.map((f) => f.name).join(', ')}.`);
  const odd = inp.funcs.filter((f) => f.target > 0 && (f.salIN > f.salUS * 1.2 || f.salAE > f.salUS * 1.2 || f.salIN < f.salUS * 0.04));
  if (odd.length) add('warn', 'Salaries', `Centre salary looks out of line with the onshore salary for ${odd.map((f) => f.name).join(', ')}. Check units and currency.`);
  if (!(inp.g.discount >= 0.04 && inp.g.discount <= 0.2)) add('warn', 'Rates', `Discount rate ${(inp.g.discount * 100).toFixed(1)}% is outside the usual 4% to 20% range.`);
  const d = inp.dests[inp.dest - 1];
  if (!(d.attr >= 0.03 && d.attr <= 0.4)) add('warn', 'Rates', `Attrition ${(d.attr * 100).toFixed(0)}% is outside the usual 3% to 40% range.`);
  const m = inp.models[inp.model - 1];
  if (m.markup < 0 || m.markup > 0.6) add('warn', 'Rates', `Provider markup ${(m.markup * 100).toFixed(0)}% is outside 0% to 60%.`);
  const noRamp = inp.funcs.filter((f) => f.target > 0 && Math.max(...f.ramp) <= 0);
  if (noRamp.length) add('fail', 'Ramp', `${noRamp.map((f) => f.name).join(', ')} never ramps up, so no one is hired.`);
  const badRamp = inp.funcs.filter((f) => f.ramp.some((v, i) => i > 0 && v < f.ramp[i - 1] - 1e-9) || f.ramp.some((v) => v > 1.5));
  if (badRamp.length) add('warn', 'Ramp', `Ramp shares for ${badRamp.map((f) => f.name).join(', ')} fall over time or exceed 150%.`);
  if (inp.weights.cost + inp.weights.speed + inp.weights.control + inp.weights.risk <= 0) add('fail', 'Scorecard', 'All scorecard weights are zero.');
  if (inp.dest === 1 && inp.origin === 5) add('warn', 'Selections', 'Work sits in India today and the destination is India. Pick UAE as the destination or a different origin.');
  if (r) {
    const sc = r.sc;
    const keys = ['total5', 'base5', 'net5', 'npv5', 'npv10', 'y5pct', 'fte5'];
    const nan = keys.filter((k) => typeof sc[k] !== 'number' || !Number.isFinite(sc[k] as number));
    if (nan.length) add('fail', 'Result', `The model returned no value for ${nan.join(', ')}. An input is probably invalid.`);
    else {
      const y5 = Number(sc.y5pct), pb = Number(sc.payback), net5 = Number(sc.net5);
      if (y5 > 0.85) add('warn', 'Result', `A ${(y5 * 100).toFixed(0)}% run-rate saving is unusually high. Check the centre salaries, the FTE ratio and the onshore salary level.`);
      else if (y5 < 0) add('warn', 'Result', 'The centre costs more than the onshore baseline at year 5. Check the origin, the scope and the salary levels.');
      else add('ok', 'Result', `Year 5 run-rate saving of ${(y5 * 100).toFixed(0)}% is within the range seen in published GCC cases (roughly 30% to 80%).`);
      if (net5 < 0 && !(pb >= 99)) add('warn', 'Result', 'Net saving over five years is negative but a payback year is shown. Check the one-time cost inputs.');
      if (pb >= 8 && pb < 99) add('warn', 'Result', `Payback of ${pb.toFixed(1)} years is long. The case depends on years 6 to 10.`);
    }
  }
  return out;
}

/** How many assumptions differ from the shipped defaults, by section. */
export function customised(inp: Inputs): { section: string; n: number }[] {
  const def = defaultInputs();
  const cmp = (a: unknown, b: unknown): number => {
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) > 1e-9 ? 1 : 0;
    if (Array.isArray(a) && Array.isArray(b)) return a.reduce<number>((s, v, i) => s + cmp(v, b[i]), 0);
    if (a && b && typeof a === 'object' && typeof b === 'object') return Object.keys(a as object).reduce((s, k) => s + cmp((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]), 0);
    return 0;
  };
  const noTarget = (arr: Inputs['funcs']): unknown => arr.map((f) => ({ ...f, target: 0 }));
  return [
    { section: 'Salary levels and function settings', n: cmp(noTarget(inp.funcs), noTarget(def.funcs)) },
    { section: 'Destination cost library', n: cmp(inp.dests, def.dests) },
    { section: 'Cities and zones', n: cmp(inp.cities, def.cities) },
    { section: 'Onshore cost base', n: cmp(inp.origins, def.origins) },
    { section: 'Operating models', n: cmp(inp.models, def.models) },
    { section: 'Scenarios', n: cmp(inp.scenarios, def.scenarios) },
    { section: 'Global assumptions and levers', n: cmp(inp.g, def.g) + cmp(inp.levers, def.levers) },
  ].filter((x) => x.n > 0);
}
