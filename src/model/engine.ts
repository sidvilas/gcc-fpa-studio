import { Evaluator } from './grid';
import { buildBook, YC, type Built } from './spec';
import { checkAll, isBlocked } from './compliance';
import type { Inputs } from './types';

export const BUCKETS = [
  { k: 'bPeople', label: 'People', color: '#0b1f3a' },
  { k: 'bFac', label: 'Facilities', color: '#1c437a' },
  { k: 'bTech', label: 'Technology', color: '#4f7cac' },
  { k: 'bMgmt', label: 'Management and admin', color: '#94a3b8' },
  { k: 'bFees', label: 'Provider and transfer fees', color: '#c9a227' },
  { k: 'bOne', label: 'One-time setup and transition', color: '#e0b94a' },
  { k: 'bTax', label: 'Transfer pricing tax effect', color: '#64748b' },
] as const;

export interface FnRow { name: string; fte: number; allIn: number; onshore: number; saving: number }
export interface RunResult {
  inputs: Inputs;
  built: Built;
  ev: Evaluator;
  s: (k: string) => number[];
  sc: Record<string, number | string>;
  fn: FnRow[];
  anatomy5: { k: string; label: string; color: string; v: number }[];
  years: number[];
}

export function run(inp: Inputs): RunResult {
  const built = buildBook(inp);
  const ev = new Evaluator(built.book);
  const cache: Record<string, number[]> = {};
  const s = (k: string): number[] => {
    if (!cache[k]) cache[k] = Array.from({ length: 11 }, (_, y) => ev.num('Model', `${YC(y)}${built.rowOf[k]}`));
    return cache[k];
  };
  const sc: Record<string, number | string> = {};
  Object.entries(built.sumRow).forEach(([k, r]) => {
    if (!k.startsWith('fn')) sc[k] = ev.get('Summary', `C${r}`) ?? 0;
  });
  const fn: FnRow[] = inp.funcs.map((f, i) => {
    const r = built.sumRow['fn' + i];
    return { name: f.name, fte: ev.num('Summary', `C${r}`), allIn: ev.num('Summary', `D${r}`), onshore: ev.num('Summary', `E${r}`), saving: ev.num('Summary', `F${r}`) };
  });
  const anatomy5 = BUCKETS.map((b) => ({ k: b.k, label: b.label, color: b.color, v: Number(sc['a_' + b.k]) || 0 }));
  return { inputs: inp, built, ev, s, sc, fn, anatomy5, years: Array.from({ length: 11 }, (_, i) => i) };
}

export const n = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? x : 0);

// ---------- Comparison of destinations and operating models ----------
export interface Metrics {
  dest: number;
  model: number;
  name: string;
  npv5: number;
  npv10: number;
  payback: number;
  irr: number | null;
  net5: number;
  total5: number;
  base5: number;
  y5pct: number;
  y5net: number;
  peakInv: number;
  y5cpf: number;
  fte5: number;
  score: number;
  status: 'ok' | 'caution' | 'excluded'; // compliance screen for the scope
  blocked: boolean; // held back from the recommendation
}

export function metricsOf(r: RunResult, dest: number, model: number): Metrics {
  const irr = typeof r.sc.irr === 'number' ? r.sc.irr : null;
  return {
    dest, model, name: r.inputs.models[model - 1].name,
    npv5: n(r.sc.npv5), npv10: n(r.sc.npv10), payback: n(r.sc.payback), irr,
    net5: n(r.sc.net5), total5: n(r.sc.total5), base5: n(r.sc.base5), y5pct: n(r.sc.y5pct), y5net: n(r.sc.y5net),
    peakInv: n(r.sc.peakInv), y5cpf: n(r.sc.y5cpf), fte5: n(r.sc.fte5), score: 0, status: 'ok', blocked: false,
  };
}

export function withSel(inp: Inputs, dest: number, model: number): Inputs {
  const c = structuredClone(inp);
  c.dest = dest;
  c.model = model;
  return c;
}

export function compareAll(inp: Inputs): Metrics[] {
  const out: Metrics[] = [];
  for (let d = 1; d <= 2; d++) for (let m = 1; m <= inp.models.length; m++) out.push(metricsOf(run(withSel(inp, d, m)), d, m));
  const w = inp.weights;
  const tot = w.cost + w.speed + w.control + w.risk || 1;
  const checks = checkAll(inp);
  out.forEach((x) => { const c = checks[x.model - 1]; x.status = c.status; x.blocked = isBlocked(inp, c); });
  [1, 2].forEach((d) => {
    const set = out.filter((x) => x.dest === d);
    const lo = Math.min(...set.map((x) => x.npv5)), hi = Math.max(...set.map((x) => x.npv5));
    set.forEach((x) => {
      const md = inp.models[x.model - 1];
      const cs = hi > lo ? 1 + (4 * (x.npv5 - lo)) / (hi - lo) : 3;
      x.score = (w.cost * cs + w.speed * md.speed + w.control * md.control + w.risk * md.risk) / tot;
    });
  });
  return out;
}

export interface CityRow { name: string; tier: number; talent: number; npv5: number; cpf: number; y5pct: number; tax: number; rent: number }
export function compareCities(inp: Inputs, dest: number): CityRow[] {
  const rows: CityRow[] = [];
  for (let i = 1; i <= 7; i++) {
    const c = structuredClone(inp);
    c.dest = dest;
    c.picks[dest - 1] = { c1: i, c2: 0, share: 0 };
    const r = run(c);
    const city = c.cities[(dest - 1) * 7 + i - 1];
    rows.push({ name: city.name, tier: city.tier, talent: city.talent, npv5: n(r.sc.npv5), cpf: n(r.sc.y5cpf), y5pct: n(r.sc.y5pct), tax: city.tax, rent: city.rent });
  }
  return rows;
}

// ---------- Sensitivities ----------
export interface Grid2D { title: string; xLabel: string; yLabel: string; xs: string[]; ys: string[]; v: number[][] }

export function wageVsScale(inp: Inputs): Grid2D {
  const xs = [-0.02, -0.01, 0, 0.01, 0.02, 0.03];
  const ys = [0.5, 0.75, 1, 1.25, 1.5];
  const v = ys.map((sc) => xs.map((dx) => {
    const c = structuredClone(inp);
    c.dests[c.dest - 1].wageInfl += dx;
    c.g.scale = inp.g.scale * sc;
    return n(run(c).sc.npv5);
  }));
  return { title: 'NPV of net saving, Y0 to Y5', xLabel: 'Change in yearly wage inflation', yLabel: 'Headcount vs plan', xs: xs.map((x) => (x >= 0 ? '+' : '') + (x * 100).toFixed(0) + ' pts'), ys: ys.map((y) => (y * 100).toFixed(0) + '%'), v };
}

export function attrVsDelay(inp: Inputs): Grid2D {
  const xs = [-0.04, 0, 0.04, 0.08, 0.12];
  const ys = [0, 3, 6, 9, 12];
  const v = ys.map((dl) => xs.map((dx) => {
    const c = structuredClone(inp);
    c.dests[c.dest - 1].attr = Math.max(0, c.dests[c.dest - 1].attr + dx);
    c.models[c.model - 1].delay = Math.min(11, dl);
    return n(run(c).sc.npv5);
  }));
  return { title: 'NPV of net saving, Y0 to Y5', xLabel: 'Change in attrition', yLabel: 'Months to first hires', xs: xs.map((x) => (x >= 0 ? '+' : '') + (x * 100).toFixed(0) + ' pts'), ys: ys.map((y) => y + ' months'), v };
}

export interface TornadoRow { label: string; low: number; high: number; lowTag: string; highTag: string }
export function tornado(inp: Inputs): TornadoRow[] {
  const base = n(run(inp).sc.npv5);
  type Mod = (c: Inputs, up: boolean) => void;
  const items: { label: string; lo: string; hi: string; mod: Mod }[] = [
    { label: 'Centre salary level', lo: '-20%', hi: '+20%', mod: (c, up) => c.funcs.forEach((f) => { const k = up ? 1.2 : 0.8; f.salIN *= k; f.salAE *= k; }) },
    { label: 'Onshore salary level', lo: '-20%', hi: '+20%', mod: (c, up) => { c.origins[c.origin - 1].mult *= up ? 1.2 : 0.8; } },
    { label: 'Wage inflation in the centre', lo: '-2 pts', hi: '+2 pts', mod: (c, up) => { c.dests[c.dest - 1].wageInfl += up ? 0.02 : -0.02; } },
    { label: 'Attrition', lo: '-5 pts', hi: '+5 pts', mod: (c, up) => { const d = c.dests[c.dest - 1]; d.attr = Math.max(0, d.attr + (up ? 0.05 : -0.05)); } },
    { label: 'Rent per sq ft', lo: '-20%', hi: '+20%', mod: (c, up) => c.cities.forEach((x) => { x.rent *= up ? 1.2 : 0.8; }) },
    { label: 'Headcount scale', lo: '-20%', hi: '+20%', mod: (c, up) => { c.g.scale *= up ? 1.2 : 0.8; } },
    { label: 'Months to first hires', lo: '-3', hi: '+3', mod: (c, up) => { const m = c.models[c.model - 1]; m.delay = Math.min(11, Math.max(0, m.delay + (up ? 3 : -3))); } },
    { label: 'Dual running months', lo: '-2', hi: '+2', mod: (c, up) => { const m = c.models[c.model - 1]; m.overlap = Math.max(0, m.overlap + (up ? 2 : -2)); } },
    { label: 'Provider markup', lo: '-20%', hi: '+20%', mod: (c, up) => { c.models[c.model - 1].markup *= up ? 1.2 : 0.8; } },
    { label: 'Currency depreciation', lo: '-1.5 pts', hi: '+1.5 pts', mod: (c, up) => { c.dests[c.dest - 1].fxDrift += up ? 0.015 : -0.015; } },
    { label: 'Cost overrun', lo: '-5 pts', hi: '+5 pts', mod: (c, up) => { const s = c.scenarios[c.scenario - 1]; s.overrun = Math.max(0, s.overrun + (up ? 0.05 : -0.05)); } },
    { label: 'Discount rate', lo: '-2 pts', hi: '+2 pts', mod: (c, up) => { c.g.discount += up ? 0.02 : -0.02; } },
  ];
  const rows = items.map((it) => {
    const a = structuredClone(inp); it.mod(a, false);
    const b = structuredClone(inp); it.mod(b, true);
    return { label: it.label, low: n(run(a).sc.npv5) - base, high: n(run(b).sc.npv5) - base, lowTag: it.lo, highTag: it.hi };
  });
  return rows.sort((x, y) => Math.max(Math.abs(y.low), Math.abs(y.high)) - Math.max(Math.abs(x.low), Math.abs(x.high)));
}

export function scenarioTable(inp: Inputs): { name: string; m: Metrics }[] {
  return [1, 2, 3].map((s) => {
    const c = structuredClone(inp);
    c.scenario = s;
    return { name: inp.scenarios[s - 1].name, m: metricsOf(run(c), c.dest, c.model) };
  });
}

// Savings by lever in Y5 for the selected case
export function leverBars(r: RunResult): { label: string; v: number }[] {
  const y = 5;
  return [
    { label: 'Automation and AI', v: r.s('autoSave')[y] },
    { label: 'Pyramid and span', v: r.s('pyrSave')[y] },
    { label: 'Lower-cost location', v: r.s('t2Save')[y] },
    { label: 'Seat optimisation', v: r.s('seatSave')[y] },
    { label: 'Vendor consolidation', v: r.s('vendorSave')[y] },
  ];
}

// ---------- Plain-language commentary, generated from the numbers ----------
export const usdM = (v: number): string => {
  const a = Math.abs(v);
  const s = a >= 1e9 ? (a / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (a / 1e6).toFixed(1) + 'M' : a >= 1e3 ? (a / 1e3).toFixed(0) + 'K' : a.toFixed(0);
  return (v < 0 ? '-$' : '$') + s;
};
export const pc = (v: number, d = 0): string => (v * 100).toFixed(d) + '%';
export const payTxt = (p: number): string => (p >= 99 ? 'beyond year 10' : p <= 0 ? 'immediate' : p.toFixed(1) + ' years');

export interface Insights { headline: string; bullets: string[]; recommendation: string }
export function insights(inp: Inputs, r: RunResult, cmp: Metrics[]): Insights {
  const dName = inp.dests[inp.dest - 1].name;
  const mName = inp.models[inp.model - 1].name;
  const city = inp.cities[(inp.dest - 1) * 7 + inp.picks[inp.dest - 1].c1 - 1].name;
  const oName = inp.origins[inp.origin - 1].name;
  const total = r.anatomy5.reduce((a, b) => a + (b.k === 'bTax' ? 0 : b.v), 0) || 1;
  const top = [...r.anatomy5].sort((a, b) => b.v - a.v)[0];
  const inDest = cmp.filter((x) => x.dest === inp.dest);
  const allowed = inDest.filter((x) => !x.blocked);
  const bestIn = [...(allowed.length ? allowed : inDest)].sort((a, b) => b.score - a.score)[0];
  const bestRaw = [...inDest].sort((a, b) => b.score - a.score)[0];
  const bestNpvIn = [...(allowed.length ? allowed : inDest)].sort((a, b) => b.npv5 - a.npv5)[0];
  const other = cmp.filter((x) => x.dest !== inp.dest && x.model === inp.model)[0];
  const thisM = cmp.find((x) => x.dest === inp.dest && x.model === inp.model)!;
  const bullets: string[] = [];
  bullets.push(`Moving work from ${oName} to ${city}, ${dName} under the ${mName.toLowerCase()} model reaches ${Math.round(n(r.sc.fte5))} FTE by year 5. It costs ${usdM(n(r.sc.total5))} over years 0 to 5 against ${usdM(n(r.sc.base5))} if the work stays where it is.`);
  bullets.push(`Net saving over years 0 to 5 is ${usdM(n(r.sc.net5))}, with a net present value of ${usdM(n(r.sc.npv5))} and payback ${payTxt(n(r.sc.payback))}. Peak cumulative investment is ${usdM(n(r.sc.peakInv))}.`);
  bullets.push(`By year 5 the centre runs at ${usdM(n(r.sc.y5cpf))} per FTE against ${usdM(n(r.sc.y5on))} onshore, a ${pc(n(r.sc.y5pct))} saving on the run rate.`);
  {
    const rr = ['bPeople', 'bFac', 'bTech', 'bMgmt', 'bFees'].map((k) => r.s(k)[5]);
    const rt = rr.reduce((a, b) => a + b, 0) || 1;
    bullets.push(`At year 5 run rate, people are ${pc(rr[0] / rt)} of centre cost, facilities ${pc(rr[1] / rt)}, technology ${pc(rr[2] / rt)} and management and admin ${pc(rr[3] / rt)}. Over five years the largest block is ${top.label.toLowerCase()} at ${pc(top.v / total)}.`);
  }
  if (other) {
    const oD = inp.dests[other.dest - 1].name;
    const diff = thisM.npv5 - other.npv5;
    bullets.push(`Same model in ${oD}: NPV ${usdM(other.npv5)}, so ${dName} is ${usdM(Math.abs(diff))} ${diff >= 0 ? 'ahead' : 'behind'} on cost over five years. Compare the control, talent and tax picture before deciding on cost alone.`);
  }
  const oneTime = n(r.sc.a_bOne) + n(r.sc.a_bFees);
  bullets.push(`Setup, transition and provider fees add up to ${usdM(oneTime)} over five years. Dual running and severance in ${oName} are the items most often underestimated.`);
  return {
    headline: `${mName} in ${dName}: ${usdM(n(r.sc.net5))} net saving over five years, payback ${payTxt(n(r.sc.payback))}`,
    bullets,
    recommendation: `In ${dName}, ${bestIn.name} ranks first among the models that pass the compliance screen, on the weighted score (cost ${pc(inp.weights.cost)}, speed ${pc(inp.weights.speed)}, control ${pc(inp.weights.control)}, low risk ${pc(inp.weights.risk)}) at ${bestIn.score.toFixed(2)} out of 5. ${bestRaw.model !== bestIn.model ? `${bestRaw.name} scores higher on paper but is not advised for this scope, so it is left out. ` : ''}The highest five-year NPV among the allowed models in ${dName} is ${bestNpvIn.name} at ${usdM(bestNpvIn.npv5)}. The gap between operating models is small next to the gap from scope, location and onshore exit costs, so confirm those first.`,
  };
}
