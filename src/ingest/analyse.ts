import { matchCity, matchDest, matchModel, matchOrigin, matchRegulated, matchScenario } from '../model/nlp';
import { detectCcy, parseQty, type Ccy } from './numbers';
import { matchFunction } from './match';
import type { Cell, ColPlan, ImportPlan, RawGrid, Role, RowPlan, SettingHit, SettingKey, TablePlan, Warning } from './types';

// ---------- header vocabulary ----------
const LABEL_RE = /^(?:funktion|abteilung|bereich|fonction|departement|funcion|departamento|funcie|function|functions|department|departments|dept|depts|team|teams|tower|towers|process|processes|service|services|area|group|vertical|unit|business unit|bu|capability|capabilities|workstream|workstreams|scope|domain|role family|job family|name|description|item|category|line|line item|activity|practice|function name|function or tower|tower or function|towers functions|functional area|sub function|subfunction|work type|portfolio|cost cent(?:er|re)|org unit|organi[sz]ation unit|sub department|sub dept|job family|dept name|department name)$/;
const FTE_W = /\b(?:mitarbeiter\w*|vza|vze|etp|effectifs?|plantilla|empleados|fte|ftes|headcount|head count|hc|heads?|positions?|seats?|resources?|staff|employees?|people|manpower|roles?|count|strength|workforce|nos?|number|qty|quantity)\b|#/;
const TARGET_W = /\b(?:target|to be|tobe|planned?|proposed|future|steady state|ultimate|maturity|in scope|scope|transition\w*|mov\w*|offshor\w*|gcc|go ?live|net new|required|demand|end state|run rate|y[3-9]|year ?[3-9])\b/;
const CURRENT_W = /\b(?:current|existing|as ?is|today|baseline|actual|onshore|present|now|in ?house|incumbent)\b/;
const SALARY_W = /\b(?:salary|salaries|ctc|wage|wages|package|compensation|per fte|per head|per employee|cost per|avg cost|average cost|annual pay|pay)\b/;
const COST_W = /\b(?:cost|spend|budget|opex|expense|expenses)\b/;

const YEAR_RE = /^(?:fy|cy)?\s?'?(20\d{2}|\d{2})(?:\s?[-/]\s?(?:20)?\d{2})?\s?(?:e|f|p|b|a|plan|forecast|budget|actual)?$/;
const yearOf = (t: string): number | undefined => {
  const m = /(?:^|\b)(?:fy|cy)?\s?'?(20\d{2}|\d{2})(?:\s?[-/]\s?(?:20)?(\d{2}))?\b/.exec(t);
  if (!m) return undefined;
  const y = m[1].length === 2 ? 2000 + Number(m[1]) : Number(m[1]);
  return y >= 2015 && y <= 2045 ? y : undefined;
};

const clean = (s: string): string => s.toLowerCase().replace(/[^a-z0-9%#&/. ]+/g, ' ').replace(/\s+/g, ' ').trim();

export function classifyHeader(raw: string): { role: Role; year?: number } {
  const t = clean(raw);
  if (!t) return { role: 'other' };
  if (/\b(?:id|code|ref|reference|grade|level|band|email|phone|date|doj|manager|gender|designation)\b/.test(t) && !/fte|headcount/.test(t)) return { role: 'other' };
  if (LABEL_RE.test(t.replace(/[./]/g, ' ').replace(/\s+/g, ' ').trim())) return { role: 'label' };
  if (/\b(?:attrition|turnover)\b/.test(t)) return { role: 'attrition' };
  const fte = FTE_W.test(t), tgt = TARGET_W.test(t), cur = CURRENT_W.test(t);
  if (/\b(?:location|city|site|campus|geo|geography|country|region|office|centre|center|hub)\b/.test(t) && !fte) return { role: 'location' };
  if (SALARY_W.test(t) && !(fte && !/per|cost|salary|ctc/.test(t))) return { role: 'salary' };
  if (COST_W.test(t) && !fte) return { role: 'costTotal' };
  if (/^(?:grand )?total\b|\btotal$|\btotal (?:fte|headcount|hc)\b/.test(t)) return { role: 'total' };
  if (fte || tgt || cur) return { role: cur && !tgt ? 'current' : tgt ? 'target' : 'fte', year: yearOf(t) };
  const compact = t.replace(/\s/g, '');
  if (YEAR_RE.test(compact) || YEAR_RE.test(t)) return { role: 'fte', year: yearOf(t) };
  if (matchCity(t) || matchDest(t)) return { role: 'locfte' };
  return { role: 'other' };
}

const NUMERIC_ROLES: Role[] = ['target', 'current', 'fte', 'total', 'locfte', 'salary', 'costTotal', 'attrition'];
const isNumRole = (r: Role): boolean => NUMERIC_ROLES.includes(r);

const TOTAL_RE = /^(?:grand |gross |net |overall |all )?(?:total|sub ?total|sum|combined|aggregate|all functions|headcount total|summe|gesamt|insgesamt|somme|suma|totaal)\b|\btotal$|\bsub ?total\b/;

const txt = (c: Cell): string | null => (typeof c === 'string' && c.trim() !== '' ? c.trim() : null);
const isEmptyRow = (r: Cell[]): boolean => r.every((c) => c === null || c === '');
const numCount = (r: Cell[]): number => r.filter((c) => typeof c === 'number' || (typeof c === 'string' && parseQty(c).n !== null && /\d/.test(c))).length;

// ---------- sheet context: currency and unit hints stated near the top ----------
interface Ctx { ccy?: Ccy; mult: number }
function contextOf(g: RawGrid): Ctx {
  const lines: string[] = [];
  g.rows.slice(0, 14).forEach((r) => r.forEach((c) => { if (typeof c === 'string') lines.push(c); }));
  (g.texts ?? []).slice(0, 12).forEach((t) => lines.push(t));
  const t = lines.join(' | ');
  let mult = 1;
  if (/in (?:usd |inr |aed )?(?:thousands|000s?)|\(\s*(?:usd|inr|aed|\$)?\s*'?000s?\s*\)|\$\s?000|'000/i.test(t)) mult = 1e3;
  else if (/in (?:usd |inr |aed )?(?:millions?|mn)|\(\s*(?:usd|\$|inr|aed)\s*m\s*\)|\$\s?m\b/i.test(t)) mult = 1e6;
  else if (/in lakhs?|\(lakhs?\)|lpa/i.test(t)) mult = 1e5;
  else if (/in crores?|\(crores?\)/i.test(t)) mult = 1e7;
  return { ccy: detectCcy(t), mult };
}

const headerMult = (h: string): number => {
  if (/\bcrores?\b|\bcr\b/i.test(h)) return 1e7;
  if (/\blakhs?\b|\blacs?\b|\blpa\b/i.test(h)) return 1e5;
  if (/'000|\b000s?\b|thousands?|\bk\b|\$k|\(k\)/i.test(h)) return 1e3;
  if (/\bmillions?\b|\bmn\b|\$m\b|\(m\)|\bmm\b/i.test(h)) return 1e6;
  return 1;
};

// ---------- finding tables ----------
interface HdrInfo { cols: Map<number, { text: string; role: Role; year?: number }>; score: number }

function headerInfo(row: Cell[], upper: Cell[] | null): HdrInfo {
  // forward-fill a group header row (a merged "FY26" above "Current" and "Target")
  const up: (string | null)[] = [];
  if (upper) {
    let last: string | null = null;
    const nonEmpty = upper.filter((c) => txt(c)).length;
    const rn = row.filter((c) => txt(c)).length;
    for (let c = 0; c < row.length; c++) {
      const u = txt(upper[c] ?? null);
      if (u) last = u;
      up[c] = nonEmpty < rn ? (u ?? last) : u;
    }
  }
  const cols = new Map<number, { text: string; role: Role; year?: number }>();
  let score = 0;
  for (let c = 0; c < row.length; c++) {
    const h = txt(row[c]);
    if (!h || h.length > 45) continue;
    const own = classifyHeader(h);
    let combined = h;
    let cl = own;
    if (up[c]) {
      const both = classifyHeader(up[c] + ' ' + h);
      if (['other', 'current', 'target', 'fte'].includes(own.role) && isNumRole(both.role)) { cl = both; combined = up[c] + ' ' + h; }
      else if (own.role === 'other' && both.role !== 'other') { cl = both; combined = up[c] + ' ' + h; }
    }
    cols.set(c, { text: combined, role: cl.role, year: cl.year ?? own.year });
    if (cl.role !== 'other') score++;
  }
  return { cols, score };
}

function isNumericCell(c: Cell): boolean {
  if (typeof c === 'number') return true;
  if (typeof c !== 'string') return false;
  const q = parseQty(c);
  return q.ok && q.n !== null;
}

interface Found { table: TablePlan; endRow: number }

function buildTable(g: RawGrid, gi: number, h: number, ctx: Ctx, title0?: string): Found | null {
  const rows = g.rows;
  const hRow = rows[h];
  // an extra header line directly above (group labels)
  let upper: Cell[] | null = null;
  const prev = rows[h - 1];
  const prevCells = prev ? prev.filter((c) => txt(c)) : [];
  if (prev && !isEmptyRow(prev) && numCount(prev) === 0 && prevCells.length >= 1 && prevCells.length <= hRow.filter((c) => txt(c)).length + 1
    && prevCells.every((c) => (txt(c) as string).length <= 30 && !/[:=]/.test(txt(c) as string)) && (prevCells.length >= 2 || hRow.filter((c) => txt(c)).length <= 2)) {
    const pi = headerInfo(prev, null);
    if (pi.score < 2 || prev.filter((c) => txt(c)).length < 3) upper = prev;
  }
  const hi = headerInfo(hRow, upper);
  if (hi.score < 1) return null;
  // body
  const bodyIdx: number[] = [];
  let blank = 0;
  for (let i = h + 1; i < rows.length; i++) {
    const r = rows[i];
    if (isEmptyRow(r)) { blank++; if (blank >= 2) break; continue; }
    blank = 0;
    if (numCount(r) === 0) {
      const hh = headerInfo(r, null);
      if (hh.score >= 3 && bodyIdx.length) break; // next table starts
    }
    bodyIdx.push(i);
    if (bodyIdx.length > 3000) break;
  }
  if (!bodyIdx.length) return null;
  const width = Math.max(hRow.length, ...bodyIdx.map((i) => rows[i].length));
  // column statistics from the body
  const stat = Array.from({ length: width }, () => ({ txt: 0, num: 0 }));
  for (const i of bodyIdx) for (let c = 0; c < width; c++) { const v = rows[i][c]; if (v === null || v === undefined) continue; if (isNumericCell(v)) stat[c].num++; else if (txt(v)) stat[c].txt++; }
  const cols: ColPlan[] = [];
  for (let c = 0; c < width; c++) {
    const hc = hi.cols.get(c);
    let role: Role = hc?.role ?? 'other';
    if (isNumRole(role) && stat[c].num === 0) role = role === 'locfte' ? 'location' : 'other';
    if (role === 'location' && stat[c].txt === 0) role = 'other';
    cols.push({ idx: c, header: hc?.text ?? '', role, numeric: stat[c].num, year: hc?.year });
  }
  // label column: the header says so, or the leftmost mostly-text column
  let labelCols = cols.filter((c) => c.role === 'label').map((c) => c.idx);
  if (!labelCols.length) {
    const t = cols.find((c) => stat[c.idx].txt > 0 && stat[c.idx].txt >= stat[c.idx].num && !isNumRole(c.role) && c.role !== 'location');
    if (t) { t.role = 'label'; labelCols = [t.idx]; }
  }
  if (!labelCols.length) return null;
  // untitled numeric columns right of the label become headcount candidates when the header named nothing
  const anyNum = cols.some((c) => isNumRole(c.role) && c.role !== 'salary' && c.role !== 'costTotal' && c.role !== 'attrition');
  let headerless = false;
  if (!anyNum) {
    const cand = cols.find((c) => c.idx > Math.min(...labelCols) && stat[c.idx].num >= Math.max(1, Math.floor(bodyIdx.length * 0.4)) && c.role === 'other');
    if (!cand) return null;
    cand.role = 'fte';
    headerless = true;
  }
  // when two label columns are adjacent (group, then sub-function) both feed the label
  const firstNum = Math.min(...cols.filter((c) => isNumRole(c.role)).map((c) => c.idx));
  labelCols = Array.from(new Set([...labelCols, ...cols.filter((c) => stat[c.idx].txt > stat[c.idx].num && c.idx < firstNum && c.role !== 'location').map((c) => c.idx)])).sort((a, b) => a - b);
  const locCol = cols.find((c) => c.role === 'location')?.idx ?? null;

  // rows
  const rp: RowPlan[] = [];
  const totals: { label: string; value: number }[] = [];
  let parent = '';
  const fteRoles: Role[] = ['target', 'current', 'fte', 'total', 'locfte'];
  const preferredFte = cols.filter((c) => fteRoles.includes(c.role));
  for (const i of bodyIdx) {
    const r = rows[i];
    const parts = labelCols.map((c) => txt(r[c] ?? null)).filter((x): x is string => !!x);
    const nums: Record<number, number | null> = {};
    const texts: Record<number, string> = {};
    let any = false;
    for (const c of cols) {
      if (isNumRole(c.role)) {
        const v = r[c.idx] ?? null;
        if (v === null) { nums[c.idx] = null; continue; }
        const q = parseQty(v, { integerLike: c.role !== 'salary' && c.role !== 'costTotal' && c.role !== 'attrition' });
        nums[c.idx] = q.n === null ? null : (c.role === 'attrition' && (q.pct || q.n > 1) ? q.n / 100 : q.n);
        if (q.n !== null && preferredFte.some((p) => p.idx === c.idx)) any = true;
        if (c.role === 'salary' || c.role === 'costTotal') { if (q.ccy) (c as ColPlan & { rowCcy?: Ccy }).rowCcy = q.ccy; }
      } else if (c.role === 'location') { const t = txt(r[c.idx] ?? null); if (t) texts[c.idx] = t; }
    }
    const label = parts.join(' ').trim();
    if (!label && !any) continue;
    if (!any) {
      // a heading with no numbers: it names the group of rows that follow
      if (label && parts.length) parent = label;
      continue;
    }
    if (!label) continue;
    const norm = label.toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const isTotal = TOTAL_RE.test(norm);
    let m = matchFunction(label);
    if (!m.id && parent && parts.length === 1) { const m2 = matchFunction(parent + ' ' + label); if (m2.id) m = { ...m2, conf: Math.min(m2.conf, 0.6) }; }
    const row: RowPlan = {
      id: `${gi}:${i}`, rowIdx: i, label, fn: isTotal ? null : m.id, conf: isTotal ? 0 : m.conf, alt: m.alt, nums, texts,
      included: !isTotal && !!m.id, kind: isTotal ? (/^(?:grand |gross |overall )?total/.test(norm) ? 'total' : 'subtotal') : 'data',
      note: isTotal ? 'Total row, not counted' : m.id ? (m.fixed ? 'Spelling matched' : undefined) : 'No matching function. Choose one or ignore.',
    };
    rp.push(row);
  }
  if (!rp.length) return null;

  // choose the headcount column(s)
  const withNums = (r: Role): ColPlan[] => cols.filter((c) => c.role === r && c.numeric > 0);
  const latest = (cs: ColPlan[]): ColPlan => cs.reduce((a, b) => ((b.year ?? 0) > (a.year ?? 0) ? b : (b.year ?? 0) === (a.year ?? 0) && b.idx > a.idx && a.year ? b : a), cs[0]);
  let fteCols: number[] = [];
  if (withNums('target').length) fteCols = [latest(withNums('target')).idx];
  else if (withNums('fte').length) fteCols = [latest(withNums('fte')).idx];
  else if (withNums('total').length) fteCols = [withNums('total')[withNums('total').length - 1].idx];
  else if (withNums('locfte').length) fteCols = withNums('locfte').map((c) => c.idx);
  else if (withNums('current').length) fteCols = [withNums('current')[withNums('current').length - 1].idx];
  if (!fteCols.length) return null;

  const sal = cols.find((c) => c.role === 'salary' && c.numeric > 0) ?? null;
  const cost = !sal ? cols.find((c) => c.role === 'costTotal' && c.numeric > 0) ?? null : null;
  const salHead = (sal ?? cost)?.header ?? '';
  const ccy: Ccy = detectCcy(salHead) ?? ((sal ?? cost) && (cols as (ColPlan & { rowCcy?: Ccy })[]).find((c) => c.idx === (sal ?? cost)!.idx)?.rowCcy) ?? ctx.ccy ?? 'USD';
  const salTarget: 'dest' | 'onshore' = /\b(?:onshore|current|today|as ?is|parent|hq|existing)\b/i.test(salHead) ? 'onshore' : /\b(?:target|offshore|gcc|india|uae|dubai|centre|center|city|pune|hyderabad|bengaluru|bangalore|chennai)\b/i.test(salHead) ? 'dest' : 'onshore';

  const first = rp[0].rowIdx, last = rp[rp.length - 1].rowIdx;
  const title = title0 ?? (g.kind === 'sheet' ? `Sheet "${g.label}", rows ${first + 1} to ${last + 1}` : g.kind === 'pdf' ? `PDF table, ${rp.length} rows` : g.kind === 'docx' ? `Word ${g.label}` : `${g.source}, rows ${first + 1} to ${last + 1}`);
  const table: TablePlan = {
    id: `${gi}:${h}`, gridIdx: gi, title, headerRow: h, cols, fteCols, salCol: sal?.idx ?? null, costCol: cost?.idx ?? null, locCol,
    ccy, salMonthly: /month|monthly|\bpm\b|p\.m\./i.test(salHead), salTarget, salMult: headerMult(salHead) * (headerMult(salHead) === 1 ? ctx.mult : 1), rows: rp, totals, score: 0, headerless, transposed: false,
  };
  for (const r of rp) if (r.kind !== 'data') { const v = sumCols(table, r); if (v !== null) totals.push({ label: r.label, value: v }); }
  markSubtotals(table);
  table.score = scoreOf(table);
  return { table, endRow: bodyIdx[bodyIdx.length - 1] };
}

export const sumCols = (t: TablePlan, r: RowPlan): number | null => {
  if (r.fteOverride !== undefined && r.fteOverride !== null) return r.fteOverride;
  let s = 0, any = false;
  for (const c of t.fteCols) { const v = r.nums[c]; if (v !== null && v !== undefined) { s += v; any = true; } }
  return any ? s : null;
};

/** A parent row whose number equals the sum of the rows below it is a sub-total, not extra people. */
function markSubtotals(t: TablePlan): void {
  const data = t.rows.filter((r) => r.kind === 'data');
  for (let i = 0; i < data.length; i++) {
    const v = sumCols(t, data[i]);
    if (!v || v <= 0) continue;
    let acc = 0;
    for (let j = i + 1; j < Math.min(data.length, i + 10); j++) {
      acc += sumCols(t, data[j]) ?? 0;
      if (j > i + 1 && Math.abs(acc - v) < 0.5) {
        const below = data.slice(i + 1, j + 1);
        const same = below.every((b) => b.fn === data[i].fn || (!b.fn && !data[i].fn));
        if (same || !data[i].fn) { data[i].kind = 'subtotal'; data[i].included = false; data[i].note = 'Equals the sum of the rows below, so it is not counted twice'; }
        break;
      }
      if (acc > v + 0.5) break;
    }
  }
}

function scoreOf(t: TablePlan): number {
  const ok = t.rows.filter((r) => r.included && r.fn);
  const distinct = new Set(ok.map((r) => r.fn)).size;
  return ok.reduce((a, r) => a + r.conf, 0) + distinct * 0.5 + (t.headerless ? -0.5 : 0);
}


/** One row per person (an HR export): count the rows per department instead of reading a headcount column. */
function rosterTable(g: RawGrid, gi: number, ctx: Ctx): TablePlan | null {
  const N = g.rows.length;
  if (N < 18) return null;
  for (let h = 0; h < Math.min(N - 15, 25); h++) {
    const hi = headerInfo(g.rows[h], null);
    const labelCands = [...hi.cols.entries()].filter(([, v]) => v.role === 'label');
    if (!labelCands.length) continue;
    const ratio = (ci: number): number => {
      const vals = g.rows.slice(h + 1).map((r) => txt(r[ci] ?? null)).filter((x): x is string => !!x);
      return vals.length ? vals.length / new Set(vals.map((x) => x.toLowerCase())).size : 0;
    };
    const labelEntry = labelCands.sort((a, b) => ratio(b[0]) - ratio(a[0]))[0];
    const numericHdr = [...hi.cols.values()].some((v) => ['fte', 'target', 'current', 'total', 'locfte'].includes(v.role));
    if (numericHdr) continue;
    const lc = labelEntry[0];
    const body = g.rows.slice(h + 1).filter((r) => !isEmptyRow(r));
    const labels = body.map((r) => txt(r[lc] ?? null)).filter((x): x is string => !!x);
    if (labels.length < 15 || labels.length < body.length * 0.6) continue;
    const distinct = new Set(labels.map((l) => l.toLowerCase()));
    if (distinct.size > Math.max(40, labels.length * 0.4) || labels.length / distinct.size < 2) continue;
    const locC = [...hi.cols.entries()].find(([, v]) => v.role === 'location')?.[0];
    const salC = [...hi.cols.entries()].find(([, v]) => v.role === 'salary')?.[0];
    const groups = new Map<string, { label: string; loc: string; n: number; sal: number; salN: number }>();
    for (const r of body) {
      const lab = txt(r[lc] ?? null);
      if (!lab || TOTAL_RE.test(lab.toLowerCase())) continue;
      const loc = locC !== undefined ? txt(r[locC] ?? null) ?? '' : '';
      const k = lab.toLowerCase() + '|' + loc.toLowerCase();
      const g0 = groups.get(k) ?? { label: lab, loc, n: 0, sal: 0, salN: 0 };
      g0.n++;
      if (salC !== undefined) { const q = parseQty(r[salC] ?? null); if (q.n !== null && q.n > 0) { g0.sal += q.n; g0.salN++; } }
      groups.set(k, g0);
    }
    const rows: RowPlan[] = [...groups.values()].map((v, i) => {
      const m = matchFunction(v.label);
      return { id: `${gi}:r${i}`, rowIdx: h + 1 + i, label: v.label + (v.loc ? ` (${v.loc})` : ''), fn: m.id, conf: m.conf, alt: m.alt, nums: { 0: v.n, 1: v.salN ? v.sal / v.salN : null }, texts: (v.loc ? { 2: v.loc } : {}) as Record<number, string>, included: !!m.id, kind: 'data' as const, note: m.id ? (m.fixed ? 'Spelling matched' : undefined) : 'No matching function. Choose one or ignore.' };
    });
    const salHead = salC !== undefined ? hi.cols.get(salC)?.text ?? '' : '';
    const t: TablePlan = {
      id: `${gi}:roster`, gridIdx: gi, title: `${g.kind === 'sheet' ? `Sheet "${g.label}"` : g.source}: employee list, ${labels.length} people counted by ${hi.cols.get(lc)?.text ?? 'department'}`,
      headerRow: h, cols: [{ idx: 0, header: 'People counted', role: 'fte', numeric: rows.length }, { idx: 1, header: salHead || 'Average pay', role: 'salary', numeric: rows.length }, { idx: 2, header: 'Location', role: 'location', numeric: 0 }],
      fteCols: [0], salCol: salC !== undefined ? 1 : null, costCol: null, locCol: locC !== undefined ? 2 : null,
      ccy: detectCcy(salHead) ?? ctx.ccy ?? 'USD', salMonthly: /month|monthly|\bpm\b/i.test(salHead), salTarget: /\b(?:target|offshore|gcc|india|uae)\b/i.test(salHead) ? 'dest' : 'onshore', salMult: headerMult(salHead),
      rows, totals: [], score: 0, headerless: false, transposed: false,
    };
    t.score = scoreOf(t) + 2;
    return t;
  }
  return null;
}

function findTables(g: RawGrid, gi: number, ctx: Ctx): TablePlan[] {
  const ro = rosterTable(g, gi, ctx);
  if (ro) return [ro];
  const out: TablePlan[] = [];
  const used = new Set<number>();
  const N = g.rows.length;
  for (let h = 0; h < N; h++) {
    if (used.has(h)) continue;
    const row = g.rows[h];
    if (isEmptyRow(row) || numCount(row) > Math.max(1, row.filter((c) => txt(c)).length)) continue;
    const hi = headerInfo(row, null);
    const nextHasNum = [1, 2, 3, 4].some((k) => { const r = g.rows[h + k]; return r && numCount(r) > 0 && r.some((c) => txt(c)); });
    const oneWord = hi.score === 1 && [...hi.cols.entries()].some(([ci, c]) => ['fte', 'target', 'current', 'total'].includes(c.role) && (txt(row[ci]) ?? '').length <= 22) && row.filter((c) => txt(c)).length <= 3;
    const strong = hi.score >= 2 || oneWord;
    if (!strong || !nextHasNum) continue;
    // a title line above the real header, or two stacked header lines: the later line is the header
    let later = false;
    for (let k = 1; k <= 4 && h + k < N; k++) {
      const r = g.rows[h + k];
      if (isEmptyRow(r)) continue;
      if (numCount(r) > 0) break;
      if (headerInfo(r, null).score >= 2) { later = true; break; }
    }
    if (later) continue;
    const f = buildTable(g, gi, h, ctx);
    if (f) { out.push(f.table); for (let k = h; k <= f.endRow; k++) used.add(k); }
  }
  // rows that start with a function name and carry a number, whatever the headers say
  {
    const rows: { i: number; label: string; nums: number[] }[] = [];
    g.rows.forEach((r, i) => {
      const lab = r.map(txt).find((x): x is string => !!x);
      if (!lab) return;
      const li = r.findIndex((c) => txt(c) === lab);
      const nums = r.slice(li + 1).filter(isNumericCell).map((c) => parseQty(c, { integerLike: true }).n as number);
      if (nums.length && !/\b\d{2,}\b/.test(lab) && matchFunction(lab).id) rows.push({ i, label: lab, nums });
    });
    const bestMapped = Math.max(0, ...out.map((t) => t.rows.filter((r) => r.included).length));
    if (rows.length >= 2 && rows.length > bestMapped + 1 || (rows.length >= 1 && !out.length)) {
      const rps: RowPlan[] = rows.map((r) => {
        const m = matchFunction(r.label);
        const isTotal = TOTAL_RE.test(r.label.toLowerCase());
        return { id: `${gi}:${r.i}`, rowIdx: r.i, label: r.label, fn: m.id, conf: m.conf, alt: m.alt, nums: { 0: r.nums[0] }, texts: {}, included: !!m.id && !isTotal, kind: 'data' as const, note: m.fixed ? 'Spelling matched' : undefined };
      });
      const t: TablePlan = { id: `${gi}:nohdr`, gridIdx: gi, title: `${g.kind === 'sheet' ? `Sheet "${g.label}"` : g.source}, rows without a header`, headerRow: -1, cols: [{ idx: 0, header: '(first number on each row)', role: 'fte', numeric: rps.length }], fteCols: [0], salCol: null, costCol: null, locCol: null, ccy: 'USD', salMonthly: false, salTarget: 'onshore', salMult: 1, rows: rps, totals: [], score: 0, headerless: true, transposed: false };
      markSubtotals(t);
      t.score = scoreOf(t);
      out.push(t);
    }
  }
  // functions across the top, one row of numbers underneath
  if (!out.length || out.every((t) => t.score < 2)) {
    for (let h = 0; h < N; h++) {
      const row = g.rows[h];
      const hits = row.map((c, ci) => ({ ci, m: txt(c) ? matchFunction(txt(c) as string) : null })).filter((x) => x.m?.id);
      if (hits.length < 2) continue;
      for (let k = 1; k <= 6 && h + k < N; k++) {
        const nr = g.rows[h + k];
        if (!nr) break;
        const vals = hits.map((x) => ({ x, q: parseQty(nr[x.ci] ?? null, { integerLike: true }) })).filter((v) => v.q.n !== null);
        if (vals.length >= Math.max(2, Math.ceil(hits.length * 0.6))) {
          const rps: RowPlan[] = vals.map((v) => ({ id: `${gi}:${h}:${v.x.ci}`, rowIdx: h, label: String(row[v.x.ci]), fn: v.x.m!.id, conf: v.x.m!.conf, alt: v.x.m!.alt, nums: { 0: v.q.n }, texts: {}, included: true, kind: 'data' as const }));
          const t: TablePlan = { id: `${gi}:t${h}`, gridIdx: gi, title: `${g.kind === 'sheet' ? `Sheet "${g.label}"` : g.source}, functions across the top (row ${h + 1})`, headerRow: h, cols: [{ idx: 0, header: txt(nr[0]) ?? 'numbers under each function', role: 'fte', numeric: rps.length }], fteCols: [0], salCol: null, costCol: null, locCol: null, ccy: 'USD', salMonthly: false, salTarget: 'onshore', salMult: 1, rows: rps, totals: [], score: 0, headerless: false, transposed: true };
          t.score = scoreOf(t);
          out.push(t);
          break;
        }
      }
    }
  }
  return out;
}

// ---------- settings ----------
const SET_KEYS: { key: SettingKey; re: RegExp }[] = [
  { key: 'name', re: /^(?:case|project|programme|program|business case|title|name|project name|case name)$/ },
  { key: 'dest', re: /\b(?:destination|offshore (?:location|country)|target (?:country|location|geography|market)|gcc (?:location|country)|move to|moving to|new (?:centre|center|hub) (?:location|country)|hub (?:location|country)|set ?up (?:country|location)|country of destination)\b/ },
  { key: 'origin', re: /\b(?:origin|source (?:country|location|geography)|current (?:location|country|base|geography)|parent (?:country|location)|hq|headquarter\w*|home (?:country|market)|where (?:the )?work (?:sits|is)(?: today)?|onshore (?:location|country)|work sits today|from)\b/ },
  { key: 'city', re: /^(?:city|site|campus|zone|free zone|location|hub|gcc city|centre location|center location|city or zone|office location|city or location)$/ },
  { key: 'model', re: /\b(?:operating model|delivery model|engagement model|sourcing model|set ?up model|structure|model|approach)\b/ },
  { key: 'scenario', re: /\b(?:scenario|case type|view)\b/ },
  { key: 'regulated', re: /\b(?:industry|sector|vertical|regulated|regulatory)\b/ },
  { key: 'discount', re: /\b(?:discount rate|wacc|hurdle rate|cost of capital)\b/ },
  { key: 'attrition', re: /\b(?:attrition|turnover)\b/ },
  { key: 'markup', re: /\b(?:markup|mark up|margin|cost.?plus|provider fee|management fee)\b/ },
  { key: 'displaced', re: /\b(?:displaced|redundan\w*|lay.?offs?|roles? (?:impacted|affected|eliminated)|onshore exit)\b/ },
];
const isKeyText = (s: string): boolean => s.length < 45 && SET_KEYS.some((k) => k.re.test(s.toLowerCase().replace(/[:=]+$/, '').trim()));

function interpret(key: SettingKey, raw: string, hits: SettingHit[], inpNames: { origins: string[]; models: string[]; scen: string[] }): SettingHit | null {
  const mk = (label: string, num?: number, text?: string, conf = 0.9): SettingHit => ({ id: `${key}:${hits.length}`, key, raw, label, num, text, conf, on: true });
  const v = raw.trim();
  if (!v) return null;
  switch (key) {
    case 'name': return v.length > 1 && v.length < 80 && !/^\d+$/.test(v) ? mk(`Name of the case: ${v}`, undefined, v, 0.8) : null;
    case 'dest': { const d = matchDest(v) || matchCity(v)?.dest || 0; return d ? mk(`Destination: ${d === 1 ? 'India' : 'UAE'}`, d) : null; }
    case 'city': { const c = matchCity(v); return c ? mk(`City: ${v} (${c.dest === 1 ? 'India' : 'UAE'})`, c.idx, String(c.dest)) : null; }
    case 'origin': { const o = matchOrigin(v); return o ? mk(`Work sits today in: ${inpNames.origins[o - 1]}`, o) : null; }
    case 'model': { const m = matchModel(v); return m ? mk(`Operating model: ${inpNames.models[m - 1]}`, m) : null; }
    case 'scenario': { const s = matchScenario(v); return s ? mk(`Scenario: ${inpNames.scen[s - 1]}`, s) : null; }
    case 'regulated': { const r = matchRegulated(v); return r >= 0 ? mk(`Regulated industry: ${r ? 'yes' : 'no'} (${v})`, r, v, 0.8) : null; }
    default: {
      const q = parseQty(v);
      if (q.n === null) return null;
      const f = q.pct || q.n > 1 ? q.n / 100 : q.n;
      if (f < 0 || f > 1) return null;
      const lbl = { discount: 'Discount rate', attrition: 'Attrition', markup: 'Provider markup', displaced: 'Roles displaced onshore' }[key as 'discount'];
      return mk(`${lbl}: ${(f * 100).toFixed(f * 100 % 1 ? 1 : 0)}%`, f);
    }
  }
}

function findSettings(grids: RawGrid[], skipRows: Set<string>, names: { origins: string[]; models: string[]; scen: string[] }): SettingHit[] {
  const hits: SettingHit[] = [];
  const have = new Set<SettingKey>();
  const tryAdd = (key: SettingKey, raw: string): void => {
    if (have.has(key)) return;
    const h = interpret(key, raw, hits, names);
    if (h) {
      hits.push(h); have.add(key);
      if (key === 'dest' && !have.has('city')) { const c = matchCity(raw); if (c) tryAdd('city', raw); }
    }
  };
  const keyOf = (label: string): SettingKey | null => {
    const l = label.toLowerCase().replace(/[:=]+$/, '').replace(/\s+/g, ' ').trim();
    if (l.length > 45) return null;
    for (const k of SET_KEYS) if (k.re.test(l)) return k.key;
    return null;
  };
  grids.forEach((g, gi) => {
    g.rows.forEach((row, ri) => {
      if (skipRows.has(`${gi}:${ri}`)) return;
      const cells = row.map((c, ci) => ({ c, ci })).filter((x) => x.c !== null && x.c !== '');
      if (!cells.length) return;
      for (let k = 0; k < cells.length; k++) {
        const t = txt(cells[k].c);
        if (!t) continue;
        // "Destination: India" in one cell
        const colon = /^([^:=]{2,40})[:=]\s*(.+)$/.exec(t);
        if (colon && keyOf(colon[1])) { tryAdd(keyOf(colon[1]) as SettingKey, colon[2]); continue; }
        const key = keyOf(t);
        if (!key) continue;
        const right = cells[k + 1];
        const rightText = right ? String(right.c) : '';
        if (right && !isKeyText(rightText)) { tryAdd(key, rightText); continue; }
        const below = g.rows[ri + 1]?.[cells[k].ci];
        if (below !== null && below !== undefined && !isKeyText(String(below))) tryAdd(key, String(below));
      }
    });
    for (const line of g.texts ?? []) {
      const m = /^([^:=]{2,40})[:=]\s*(.+)$/.exec(line);
      if (m) { const key = keyOf(m[1]); if (key) tryAdd(key, m[2]); }
    }
  });
  return hits;
}

// ---------- the plan ----------
export function buildPlan(grids: RawGrid[], fileNames: string[], readWarnings: Warning[], names: { origins: string[]; models: string[]; scen: string[] }): ImportPlan {
  const warnings: Warning[] = [...readWarnings];
  let tables: TablePlan[] = [];
  const skip = new Set<string>();
  grids.forEach((g, gi) => {
    if (g.kind === 'text') return;
    const ctx = contextOf(g);
    const ts = findTables(g, gi, ctx);
    // PDF pages repeat their header: join tables with the same header on the same grid
    const merged: TablePlan[] = [];
    for (const t of ts) {
      const sig = t.cols.map((c) => c.header.toLowerCase()).join('|');
      const same = merged.find((m) => m.gridIdx === t.gridIdx && m.cols.map((c) => c.header.toLowerCase()).join('|') === sig && g.kind === 'pdf');
      if (same) { same.rows.push(...t.rows); same.totals.push(...t.totals); same.score = scoreOf(same); } else merged.push(t);
    }
    merged.forEach((t) => skip.add(`${gi}:${t.headerRow}`));
    g.rows.forEach((r, ri) => { if (numCount(r) === 0 && !isEmptyRow(r) && headerInfo(r, null).score >= 2) skip.add(`${gi}:${ri}`); });
    tables.push(...merged);
  });
  tables = tables.sort((a, b) => b.score - a.score);
  const settings = findSettings(grids, skip, names);

  // free text for the sentence reader
  const longText: string[] = [];
  grids.forEach((g) => {
    (g.texts ?? []).forEach((t) => { if (t.length > 25) longText.push(t); });
    g.rows.forEach((r) => { const cells = r.filter((c) => c !== null && c !== ''); if (cells.length === 1 && typeof cells[0] === 'string' && cells[0].length > 25 && /\s/.test(cells[0])) longText.push(cells[0]); });
  });
  const freeText = Array.from(new Set(longText)).slice(0, 12).join('. ');

  let useTables: number[] = tables.length ? [0] : [];
  let combine = false;
  if (tables.length > 1) {
    const sig = (t: TablePlan): string => t.cols.filter((c) => c.role !== 'other').map((c) => c.role + ':' + c.header.toLowerCase()).join('|');
    const sameAsBest = tables.map((t, i) => ({ t, i })).filter((x) => x.t.gridIdx !== tables[0].gridIdx && sig(x.t) === sig(tables[0]) && x.t.rows.filter((r) => r.included).length >= 2);
    if (sameAsBest.length) {
      useTables = [0, ...sameAsBest.map((x) => x.i)];
      combine = true;
      warnings.push({ level: 'info', msg: `Found ${useTables.length} tables with the same layout (${useTables.map((i) => tables[i].title).join('; ')}). They were added together. Untick one below if they overlap.` });
    } else warnings.push({ level: 'info', msg: `Found ${tables.length} tables. Using the best match: ${tables[0].title}. You can pick another below.` });
  }
  if (!tables.length) warnings.push({ level: grids.length && (freeText || settings.length) ? 'info' : 'error', msg: freeText || settings.length ? 'No headcount table found. Using the sentences and settings in the file instead.' : 'No table of functions and headcount was found. Check that the file has a column of function names and a column of headcount.' });
  const best = tables[0];
  if (best?.headerless) warnings.push({ level: 'warn', msg: 'No header row was recognised. The first number on each row was taken as the headcount.' });
  if (best) {
    const alts = best.cols.filter((c) => ['target', 'current', 'fte', 'total'].includes(c.role) && c.numeric > 0);
    if (alts.length > 1) warnings.push({ level: 'info', msg: `Several headcount columns were found (${alts.map((c) => c.header || 'column ' + (c.idx + 1)).join(', ')}). Using "${best.cols.find((c) => c.idx === best.fteCols[0])?.header || 'column ' + (best.fteCols[0] + 1)}". Change it below if that is wrong.` });
    else if (best.cols.find((c) => c.idx === best.fteCols[0])?.role === 'current') warnings.push({ level: 'warn', msg: 'Only a current headcount column was found. It is used as the target. Edit the numbers below if the target is different.' });
  }
  return { fileNames, grids, tables, useTables, combine, settings, warnings, freeText, useSalaries: true };
}
