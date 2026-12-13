import { matchCity, parsePrompt } from '../model/nlp';
import { FUNC_IDS } from '../model/library';
import { RATES } from '../model/rates';
import type { Inputs } from '../model/types';
import { sumCols } from './analyse';
import type { ImportPlan, RowPlan, TablePlan, Warning } from './types';

export interface Resolved {
  inputs: Inputs;
  lines: string[]; // what was applied, in plain words
  warnings: Warning[];
  fte: number;
  mappedRows: number;
  unmapped: { label: string; fte: number }[];
  ok: boolean;
}

const usedTables = (p: ImportPlan): TablePlan[] => p.useTables.map((i) => p.tables[i]).filter(Boolean);

export function rowFte(t: TablePlan, r: RowPlan): number | null {
  const v = sumCols(t, r);
  return v === null || !Number.isFinite(v) || v < 0 ? null : v;
}

const bandOk = (v: number, ref: number): boolean => v >= ref * 0.3 && v <= ref * 3.5;

export function resolve(plan: ImportPlan, base: Inputs, fileName: string): Resolved {
  const inp = structuredClone(base);
  const lines: string[] = [];
  const warnings: Warning[] = [];
  const tables = usedTables(plan);
  const byFn: Record<string, number> = {};
  const unmapped: { label: string; fte: number }[] = [];
  let mappedRows = 0, allRowsFte = 0;
  const locFte: Record<string, number> = {};
  const salAcc: Record<string, { w: number; s: number; alt: number; t: TablePlan }> = {};
  const salNotes: string[] = [];
  let salSkipped = 0, salDestSeen = false, salOnshoreSeen = false;

  for (const t of tables) {
    for (const r of t.rows) {
      if (r.kind !== 'data') continue;
      const f = rowFte(t, r);
      if (f === null) continue;
      allRowsFte += f;
      const cur = t.cols.find((c) => c.role === 'current' && c.numeric > 0), tgt = t.cols.find((c) => c.role === 'target' && c.numeric > 0);
      if (cur && tgt) {
        const a = r.nums[cur.idx], b = r.nums[tgt.idx];
        if (a && b && a >= 20 && (b < a * 0.1 || b > a * 10)) warnings.push({ level: 'warn', msg: `"${r.label}": current ${a} and target ${b} are very different. Check for a typo or a unit slip.` });
      }
      if (!r.fn || !r.included) { if (!r.fn && f > 0) unmapped.push({ label: r.label, fte: f }); continue; }
      byFn[r.fn] = (byFn[r.fn] ?? 0) + f;
      mappedRows++;
      if (t.locCol !== null && r.texts[t.locCol]) locFte[r.texts[t.locCol]] = (locFte[r.texts[t.locCol]] ?? 0) + f;
      if (t.locCol === null) for (const c of t.cols) { const v = r.nums[c.idx]; if (c.role === 'locfte' && v && v > 0) locFte[c.header] = (locFte[c.header] ?? 0) + v; }
      // salary: collected now, matched to India, the UAE or onshore once all settings are known
      const sc = t.salCol ?? t.costCol;
      if (plan.useSalaries && sc !== null) {
        const raw = r.nums[sc];
        if (raw !== null && raw !== undefined && raw > 0) {
          const per = raw * t.salMult; // as written, read as a per-person amount
          const tot = t.salCol === null && f > 0 ? per / f : per; // a total cost column becomes cost per FTE
          const k = (t.salMonthly ? 12 : 1) / (RATES[t.ccy] ?? 1);
          const w = f || 1;
          const key = `${r.fn}|${tables.indexOf(t)}`;
          const a = (salAcc[key] ??= { w: 0, s: 0, alt: 0, t });
          a.w += w; a.s += tot * k * w; a.alt += per * k * w;
        }
      }
    }
    // reconcile with the document's own total
    for (const tot of t.totals.filter((x) => /^(?:grand |gross |overall )?total/i.test(x.label.trim()) || /^total/i.test(x.label.replace(/^\S+\s+/, '').trim()))) {
      const sumAll = t.rows.filter((r) => r.kind === 'data').reduce((a, r) => a + (rowFte(t, r) ?? 0), 0);
      if (tot.value > 0 && Math.abs(sumAll - tot.value) > Math.max(1, tot.value * 0.01)) {
        warnings.push({ level: 'warn', msg: `The file's own total says ${Math.round(tot.value)} but its rows add to ${Math.round(sumAll)}. Check for a missing or duplicated row.` });
        break;
      }
    }
  }

  // headcount
  const total = Object.values(byFn).reduce((a, b) => a + b, 0);
  const useTextOnly = total <= 0;
  if (!useTextOnly) {
    FUNC_IDS.forEach((id) => {
      const i = inp.funcs.findIndex((f) => f.id === id);
      if (i >= 0) inp.funcs[i].target = Math.round(byFn[id] ?? 0);
    });
    inp.funcs.forEach((f) => { if (!(f.id in byFn)) f.target = 0; });
    lines.push('Headcount: ' + inp.funcs.filter((f) => f.target > 0).map((f) => `${f.name} ${f.target}`).join(', '));
    inp.g.scale = 1;
  }

  // sentences and settings
  const note = (m: string): void => { lines.push(m); };
  if (plan.freeText && (useTextOnly || plan.settings.length === 0)) {
    const r = parsePrompt(plan.freeText, inp);
    const keep = useTextOnly ? null : inp.funcs.map((f) => f.target);
    Object.assign(inp, r.inputs);
    if (keep) inp.funcs.forEach((f, i) => { f.target = keep[i]; });
    const useful = r.notes.filter((n) => !/^No known words/.test(n));
    useful.forEach(note);
    if (useTextOnly && useful.some((n) => /FTE|Headcount|Functions/.test(n))) lines.unshift('Headcount read from sentences in the file');
  }
  let destHit = 0;
  for (const s of plan.settings) {
    if (!s.on) continue;
    note(s.label);
    switch (s.key) {
      case 'dest': inp.dest = s.num as number; destHit = s.num as number; break;
      case 'city': { const d = Number(s.text); if (!destHit) inp.dest = d; inp.picks[d - 1] = { c1: s.num as number, c2: 0, share: 0 }; break; }
      case 'origin': inp.origin = s.num as number; break;
      case 'model': inp.model = s.num as number; break;
      case 'scenario': inp.scenario = s.num as number; break;
      case 'regulated': inp.g.regulated = s.num as number; break;
      case 'discount': inp.g.discount = s.num as number; break;
      case 'attrition': inp.dests[inp.dest - 1].attr = s.num as number; break;
      case 'markup': inp.models[inp.model - 1].markup = s.num as number; break;
      case 'displaced': inp.g.displaced = s.num as number; break;
      case 'name': inp.name = s.text as string; break;
    }
  }
  if (!plan.settings.some((s) => s.on && s.key === 'name')) inp.name = fileName.replace(/\.[^.]+$/, '') || inp.name;

  // locations written per row
  const locKeys = Object.keys(locFte);
  if (locKeys.length) {
    const tally: Record<string, { dest: number; idx: number; fte: number }> = {};
    const anyCity = plan.settings.some((s) => s.on && s.key === 'city');
    for (const k of locKeys) {
      const c = cityOf(k);
      if (c) { const key = c.dest + ':' + c.idx; tally[key] = { ...c, fte: (tally[key]?.fte ?? 0) + locFte[k] }; }
    }
    const list = Object.values(tally).sort((a, b) => b.fte - a.fte);
    if (list.length && !anyCity) {
      const byDest: Record<number, number> = {};
      list.forEach((x) => { byDest[x.dest] = (byDest[x.dest] ?? 0) + x.fte; });
      const mainDest = Number(Object.entries(byDest).sort((a, b) => b[1] - a[1])[0][0]);
      if (!destHit) inp.dest = mainDest;
      if (Object.keys(byDest).length > 1) warnings.push({ level: 'warn', msg: `The file lists both India and the UAE (${Math.round(byDest[1] ?? 0)} and ${Math.round(byDest[2] ?? 0)} FTE). The model runs one destination at a time. ${inp.dest === 1 ? 'India' : 'UAE'} is selected. Compare both on the India vs UAE tab.` });
      const inDest = list.filter((x) => x.dest === inp.dest);
      if (inDest.length) {
        const a = inDest[0], b = inDest[1];
        const share = b ? b.fte / (a.fte + b.fte) : 0;
        inp.picks[inp.dest - 1] = b && share >= 0.1 ? { c1: a.idx, c2: b.idx, share } : { c1: a.idx, c2: 0, share: 0 };
        note(`City from the file: ${inp.cities[(inp.dest - 1) * 7 + a.idx - 1].name}${b && share >= 0.1 ? ` and ${inp.cities[(inp.dest - 1) * 7 + b.idx - 1].name} (${Math.round(share * 100)}%)` : ''}`);
        if (inDest.length > 2) warnings.push({ level: 'info', msg: 'More than two cities appear in the file. The two largest are used.' });
      }
    }
    const unknown = locKeys.filter((k) => !cityOf(k));
    if (unknown.length) warnings.push({ level: 'info', msg: `Locations not in the library were ignored: ${unknown.slice(0, 4).join(', ')}.` });
  }

  // salaries
  if (plan.useSalaries && Object.keys(salAcc).length) {
    const merged: Record<string, { w: number; s: number; alt: number; costTotal: boolean }> = {};
    for (const [key, a] of Object.entries(salAcc)) {
      const fid = key.split('|')[0];
      const hdr = a.t.cols.find((c) => c.idx === (a.t.salCol ?? a.t.costCol))?.header ?? '';
      const stated = /onshore|current|today|as.?is/i.test(hdr);
      let tg: 'dest' | 'onshore' | null = a.t.salTarget;
      if (a.t.ccy === 'INR' && !stated) tg = inp.dest === 1 ? 'dest' : inp.origin === 5 ? 'onshore' : null;
      if (a.t.ccy === 'AED' && !stated) tg = inp.dest === 2 ? 'dest' : null;
      if (tg === null) { salSkipped++; continue; }
      const m = (merged[fid + '|' + tg] ??= { w: 0, s: 0, alt: 0, costTotal: a.t.salCol === null });
      m.w += a.w; m.s += a.s; m.alt += a.alt;
    }
    for (const [key, a] of Object.entries(merged)) {
      const [fid, target] = key.split('|');
      const i = inp.funcs.findIndex((f) => f.id === fid);
      if (i < 0 || a.w <= 0) continue;
      let avg = a.s / a.w;
      const field = target === 'dest' ? (inp.dest === 1 ? 'salIN' : 'salAE') : 'salUS';
      const ref = inp.funcs[i][field];
      const adj = (x: number): number => (target === 'dest' ? x : x / (inp.origins[inp.origin - 1].mult || 1));
      if (!bandOk(adj(avg), ref) && a.costTotal && bandOk(adj(a.alt / a.w), ref)) avg = a.alt / a.w; // it was cost per person, not a total
      const val = adj(avg);
      if (!bandOk(val, ref)) { salSkipped++; continue; }
      inp.funcs[i][field] = Math.round(val / 100) * 100;
      if (target === 'dest') salDestSeen = true; else salOnshoreSeen = true;
      salNotes.push(`${inp.funcs[i].name} ${Math.round(avg / 1000)}K`);
    }
    if (salNotes.length) note(`Salaries from the file used as ${salDestSeen && salOnshoreSeen ? 'centre and onshore' : salDestSeen ? `${inp.dest === 1 ? 'India' : 'UAE'}` : 'onshore'} base salary: ${salNotes.join(', ')}`);
    if (salSkipped) warnings.push({ level: 'warn', msg: `${salSkipped} salary figure${salSkipped > 1 ? 's' : ''} looked out of range or did not match the destination or currency, so the default salary was kept. Check the unit in the file.` });
  }

  // checks on what was read
  if (unmapped.length) {
    const u = unmapped.reduce((a, b) => a + b.fte, 0);
    const share = allRowsFte ? u / allRowsFte : 0;
    warnings.push({ level: share > 0.2 ? 'warn' : 'info', msg: `${unmapped.length} row${unmapped.length > 1 ? 's' : ''} did not match a function (${unmapped.slice(0, 4).map((x) => `${x.label} ${Math.round(x.fte)}`).join(', ')}${unmapped.length > 4 ? ', ...' : ''}), ${Math.round(u)} FTE or ${Math.round(share * 100)}% of the file. Assign them in the table or they are left out.` });
  }
  const fte = inp.funcs.reduce((a, f) => a + f.target, 0);
  if (!useTextOnly) {
    if (fte > 30000) warnings.push({ level: 'warn', msg: `${fte} FTE is far larger than a typical centre. Check the unit (are these thousands?) and that a total row was not counted.` });
    else if (fte > 12000) warnings.push({ level: 'info', msg: `${fte} FTE is very large. The model is built for centres up to about 10,000.` });
    if (fte < 15) warnings.push({ level: 'warn', msg: `Only ${fte} FTE. A centre this small does not recover its fixed costs. Check the numbers.` });
    const frac = tables.some((t) => t.rows.some((r) => { const v = rowFte(t, r); return v !== null && v % 1 !== 0; }));
    if (frac) warnings.push({ level: 'info', msg: 'Some headcount values had decimals (part-time or partial FTE). They were added up and rounded per function.' });
  }
  const embedded = tables.flatMap((t) => t.rows.filter((r) => r.included && /\b\d{2,}\b/.test(r.label)));
  if (embedded.length) warnings.push({ level: 'warn', msg: `${embedded.length} row label${embedded.length > 1 ? 's' : ''} contain numbers (${embedded.slice(0, 2).map((r) => '"' + r.label.slice(0, 28) + '"').join(', ')}). In a PDF that usually means two columns ran together. Check the numbers against the document.` });
  const applied = !useTextOnly || lines.length > 0;
  const ok = applied && fte > 0;
  if (!applied) warnings.push({ level: 'error', msg: tables.length ? 'None of the rows matched one of the nine functions, so there is nothing to apply. Assign a function to each row in the table, or use the template.' : 'Nothing in this file could be used. Use the template or describe the centre in words.' });
  return { inputs: inp, lines, warnings, fte, mappedRows, unmapped, ok };
}

const cityOf = (text: string): { dest: number; idx: number } | null => matchCity(text);
