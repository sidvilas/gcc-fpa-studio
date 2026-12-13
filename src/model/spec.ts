import { colL, Sheet, type Book } from './grid';
import { CITY_COLS, DEST_COLS, FUNC_COLS, GLOBAL_SPECS, LEVER_LABELS, MODEL_COLS, ORIGIN_COLS, SCEN_COLS, type ColSpec } from './library';
import type { Inputs } from './types';

/** Column letter for year y. Y0 sits in column C, Y1 in D ... Y10 in M. */
export const YC = (y: number): string => colL(3 + y);

export interface TableRef { r0: number; n: number; cols: Record<string, string> }
export interface Built {
  book: Book;
  rowOf: Record<string, number>; // Model rows
  drRow: Record<string, number>; // Drivers rows
  sumRow: Record<string, number>; // Summary rows
  fnKeys: string[];
}

const ABS = (sh: string, col: string, row: number): string => `${sh}!$${col}$${row}`;

class InputsBuilder {
  sh = new Sheet('Inputs');
  r = 1;
  sc: Record<string, string> = {};
  tb: Record<string, TableRef> = {};
  ser: Record<string, number> = {};

  title(t: string, note?: string): void {
    this.sh.set(`A${this.r}`, { v: t, st: 'h1' });
    this.r++;
    if (note) { this.sh.set(`A${this.r}`, { v: note, st: 'note' }); this.r++; }
    this.r++;
  }
  section(t: string): void {
    this.sh.set(`A${this.r}`, { v: t, st: 'sec' });
    this.r++;
  }
  scalar(key: string, label: string, v: number | string, fmt: string, note?: string): void {
    this.sh.set(`A${this.r}`, { v: label, st: 'lbl' });
    this.sh.set(`C${this.r}`, { v, fmt, st: 'in' });
    if (note) this.sh.set(`D${this.r}`, { v: note, st: 'note' });
    this.sc[key] = ABS('Inputs', 'C', this.r);
    this.r++;
  }
  table(key: string, cols: ColSpec[], rows: Record<string, unknown>[]): void {
    cols.forEach((c, i) => this.sh.set(`${colL(i + 1)}${this.r}`, { v: c.label, st: 'hdr' }));
    this.r++;
    const r0 = this.r;
    const colsMap: Record<string, string> = {};
    cols.forEach((c, i) => (colsMap[c.k] = colL(i + 1)));
    rows.forEach((row, ri) => {
      cols.forEach((c, i) => {
        const v = row[c.k] as number | string;
        this.sh.set(`${colL(i + 1)}${r0 + ri}`, { v, fmt: c.fmt, st: c.fmt === 'text' ? 'lbl' : 'in' });
      });
    });
    this.tb[key] = { r0, n: rows.length, cols: colsMap };
    this.r = r0 + rows.length + 1;
  }
  series(key: string, labels: string[], values: number[][], fmt: string): void {
    this.sh.set(`A${this.r}`, { v: 'Year', st: 'hdr' });
    for (let y = 1; y <= 10; y++) this.sh.set(`${YC(y)}${this.r}`, { v: `Y${y}`, st: 'hdr' });
    this.r++;
    this.ser[key] = this.r;
    labels.forEach((l, i) => {
      this.sh.set(`A${this.r + i}`, { v: l, st: 'lbl' });
      values[i].forEach((v, k) => this.sh.set(`${YC(k + 1)}${this.r + i}`, { v, fmt, st: 'in' }));
    });
    this.r += labels.length + 1;
  }
  rng(t: string, k: string): string {
    const T = this.tb[t];
    const c = T.cols[k];
    return `Inputs!$${c}$${T.r0}:$${c}$${T.r0 + T.n - 1}`;
  }
  cell(t: string, i: number, k: string): string {
    const T = this.tb[t];
    return `Inputs!$${T.cols[k]}$${T.r0 + i}`;
  }
  sref(key: string, i: number, y: number): string {
    return `Inputs!${YC(y)}$${this.ser[key] + i}`;
  }
}

interface RowSpec {
  key?: string;
  label: string;
  unit?: string;
  fmt?: string;
  sec?: boolean;
  tot?: boolean;
  sum5?: boolean;
  f?: (y: number) => string | number | undefined;
}

export function buildBook(inp: Inputs): Built {
  // ---------- Inputs ----------
  const I = new InputsBuilder();
  I.title(`${inp.name}: inputs`, 'Blue cells are inputs. Change them and every other sheet recalculates. All money is in USD.');
  I.section('Selections');
  I.scalar('dest', 'Destination (1 India, 2 UAE)', inp.dest, 'int');
  I.scalar('origin', 'Where the work sits today (1 US, 2 UK, 3 W. Europe, 4 Gulf, 5 India)', inp.origin, 'int');
  I.scalar('model', 'Operating model (1 Captive, 2 BOT, 3 Assisted, 4 JV, 5 Managed, 6 Hybrid, 7 Virtual)', inp.model, 'int');
  I.scalar('scenario', 'Scenario (1 Bear, 2 Base, 3 Bull)', inp.scenario, 'int');
  I.r++;
  I.section('Location choice for each destination (city number within the country, 1 to 7; 0 = none for the second city)');
  I.table('pick', [
    { k: 'name', label: 'Destination', fmt: 'text' },
    { k: 'c1', label: 'Primary city', fmt: 'int' },
    { k: 'c2', label: 'Second city', fmt: 'int' },
    { k: 'share', label: 'Share of FTE in second city', fmt: 'pct' },
  ], inp.picks.map((p, i) => ({ name: inp.dests[i].name, ...p })));
  I.section('Global assumptions');
  GLOBAL_SPECS.forEach((s) => I.scalar('g_' + s.k, s.label, inp.g[s.k], s.fmt, s.note));
  I.r++;
  I.section('Functions: what moves, how many people, how fast');
  I.table('fn', FUNC_COLS, inp.funcs as unknown as Record<string, unknown>[]);
  I.section('Ramp: share of target FTE reached by the end of each year');
  I.series('ramp', inp.funcs.map((f) => f.name), inp.funcs.map((f) => f.ramp), 'pct');
  I.section('Optimisation levers (share by year)');
  I.series('lev', LEVER_LABELS.map((l) => l.label), LEVER_LABELS.map((l) => inp.levers[l.k]), 'pct');
  I.scalar('tier2Idx', 'Cost of the lower-cost location vs the main city', inp.levers.tier2Idx, 'x');
  I.r++;
  I.section('Destination cost library');
  I.table('dst', DEST_COLS, inp.dests as unknown as Record<string, unknown>[]);
  I.section('City and zone library (rows 1-7 India, rows 8-14 UAE)');
  I.table('city', CITY_COLS, inp.cities as unknown as Record<string, unknown>[]);
  I.section('Where the work sits today');
  I.table('org', ORIGIN_COLS, inp.origins as unknown as Record<string, unknown>[]);
  I.section('Operating models');
  I.table('mdl', MODEL_COLS, inp.models as unknown as Record<string, unknown>[]);
  I.section('Scenarios');
  I.table('scn', SCEN_COLS, inp.scenarios as unknown as Record<string, unknown>[]);

  // ---------- Drivers ----------
  const D = new Sheet('Drivers');
  const drRow: Record<string, number> = {};
  let dr = 1;
  D.set('A1', { v: 'Drivers: the active assumptions picked from the library by your selections', st: 'h1' });
  dr = 3;
  const drv = (key: string, label: string, f: string, fmt = 'num'): void => {
    D.set(`A${dr}`, { v: label, st: 'lbl' });
    D.set(`C${dr}`, { f, fmt, st: 'calc' });
    drRow[key] = dr;
    dr++;
  };
  const DR = (k: string): string => `Drivers!$C$${drRow[k]}`;
  const G = (k: string): string => I.sc['g_' + k];

  drv('dest', 'Destination', I.sc.dest, 'int');
  drv('org', 'Origin', I.sc.origin, 'int');
  drv('mdl', 'Operating model', I.sc.model, 'int');
  drv('scn', 'Scenario', I.sc.scenario, 'int');
  drv('base', 'City table offset', `(${DR('dest')}-1)*7`, 'int');
  drv('c1', 'Primary city', `INDEX(${I.rng('pick', 'c1')},${DR('dest')})`, 'int');
  drv('c2', 'Second city', `INDEX(${I.rng('pick', 'c2')},${DR('dest')})`, 'int');
  drv('c2e', 'Second city used', `IF(${DR('c2')}=0,${DR('c1')},${DR('c2')})`, 'int');
  drv('sh', 'Share in second city', `IF(${DR('c2')}=0,0,INDEX(${I.rng('pick', 'share')},${DR('dest')}))`, 'pct');
  const blend = (k: string): string =>
    `(1-${DR('sh')})*INDEX(${I.rng('city', k)},${DR('base')}+${DR('c1')})+${DR('sh')}*INDEX(${I.rng('city', k)},${DR('base')}+${DR('c2e')})`;
  drv('rent', 'Rent USD per sq ft per year', blend('rent'));
  drv('salIdx', 'Salary index', blend('salIdx'), 'x');
  drv('attrAdj', 'Attrition adjustment', blend('attrAdj'), 'pct');
  drv('tax', 'Tax rate on centre profit', blend('tax'), 'pct');
  drv('talent', 'Talent depth', blend('talent'), 'num');
  DEST_COLS.filter((c) => c.k !== 'name').forEach((c) => drv('d_' + c.k, `Destination: ${c.label}`, `INDEX(${I.rng('dst', c.k)},${DR('dest')})`, c.fmt));
  ORIGIN_COLS.filter((c) => c.k !== 'name').forEach((c) => drv('o_' + c.k, `Origin: ${c.label}`, `INDEX(${I.rng('org', c.k)},${DR('org')})`, c.fmt));
  MODEL_COLS.filter((c) => c.k !== 'name').forEach((c) => drv('m_' + c.k, `Model: ${c.label}`, `INDEX(${I.rng('mdl', c.k)},${DR('mdl')})`, c.fmt));
  SCEN_COLS.filter((c) => c.k !== 'name').forEach((c) => drv('s_' + c.k, `Scenario: ${c.label}`, `INDEX(${I.rng('scn', c.k)},${DR('scn')})`, c.fmt));
  drv('wageInfl', 'Wage inflation (with scenario)', `${DR('d_wageInfl')}+${DR('s_wageAdj')}`, 'pct');
  drv('rentEsc', 'Rent escalation (with scenario)', `${DR('d_rentEsc')}+${DR('s_rentAdj')}`, 'pct');
  drv('fxDrift', 'Currency depreciation (with scenario)', `${DR('d_fxDrift')}+${DR('s_fxAdj')}`, 'pct');
  drv('attr', 'Attrition (with city and scenario)', `${DR('d_attr')}+${DR('attrAdj')}+${DR('s_attrAdj')}`, 'pct');
  drv('delay', 'Months to first hires (with scenario)', `MIN(11,MAX(0,${DR('m_delay')}+${DR('s_delayAdj')}))`, 'num');
  drv('effTax', 'Effective tax rate on centre profit', `MAX(${DR('tax')},${G('pillar2')}*0.15)`, 'pct');

  // ---------- Model ----------
  const M = new Sheet('Model');
  const rows: RowSpec[] = [];
  const add = (r: RowSpec): void => { rows.push(r); };
  const sec = (label: string): void => add({ label, sec: true });
  const rowOf: Record<string, number> = {};
  const m = (k: string, y: number): string => `${YC(y)}${rowOf[k]}`;
  const n = inp.funcs.length;
  const idx = Array.from({ length: n }, (_, i) => i);
  const Fn = (i: number, k: string): string => I.cell('fn', i, k);
  const sumOf = (prefix: string, y: number): string => idx.map((i) => m(`${prefix}${i}`, y)).join('+');
  const L = (k: string, y: number): string => `${G('levOn')}*${I.sref('lev', LEVER_LABELS.findIndex((l) => l.k === k), y)}`;

  sec('Timeline and indices');
  add({ key: 'yr', label: 'Year', fmt: 'int', f: (y) => y });
  add({ key: 'wIdx', label: 'Destination wage index (USD terms)', fmt: 'x', f: (y) => (y === 0 ? 1 : `((1+${DR('wageInfl')})/(1+${DR('fxDrift')}))^(${m('yr', y)}-1)`) });
  add({ key: 'oIdx', label: 'Onshore wage index', fmt: 'x', f: (y) => (y === 0 ? 1 : `(1+${DR('o_infl')})^(${m('yr', y)}-1)`) });
  add({ key: 'rIdx', label: 'Rent index (USD terms)', fmt: 'x', f: (y) => (y === 0 ? 1 : `((1+${DR('rentEsc')})/(1+${DR('fxDrift')}))^(${m('yr', y)}-1)`) });
  add({ key: 'tIdx', label: 'Technology price index', fmt: 'x', f: (y) => (y === 0 ? 1 : `(1+${G('techInfl')})^(${m('yr', y)}-1)`) });
  add({ key: 'df', label: 'Discount factor', fmt: 'x4', f: (y) => `1/(1+${G('discount')})^${m('yr', y)}` });
  add({ key: 'autoY', label: 'Automation: share of FTE removed (year end)', fmt: 'pct', f: (y) => (y === 0 ? undefined : L('auto', y)) });
  add({ key: 'autoE', label: 'Automation: average share in year', fmt: 'pct', f: (y) => (y === 0 ? undefined : `(${y === 1 ? '0' : L('auto', y - 1)}+${L('auto', y)})/2`) });
  add({ key: 'delayF', label: 'Share of year 1 with the centre staffing up', fmt: 'pct', f: (y) => (y === 0 ? undefined : y === 1 ? `(12-${DR('delay')})/12` : 1) });

  sec('Headcount');
  idx.forEach((i) => add({ key: `fb${i}`, label: `${inp.funcs[i].name}: FTE at year end (before automation)`, fmt: 'fte', f: (y) => (y === 0 ? 0 : `${G('scale')}*${Fn(i, 'target')}*${I.sref('ramp', i, y)}*${DR('s_hireAch')}`) }));
  add({ key: 'fbT', label: 'Total FTE at year end (before automation)', fmt: 'fte', tot: true, f: (y) => (y === 0 ? 0 : sumOf('fb', y)) });
  add({ key: 'fgT', label: 'Total FTE at year end in the centre', fmt: 'fte', tot: true, f: (y) => (y === 0 ? 0 : `${m('fbT', y)}*(1-${m('autoY', y)})`) });
  idx.forEach((i) => add({ key: `ab${i}`, label: `${inp.funcs[i].name}: average FTE before automation`, fmt: 'fte', f: (y) => (y === 0 ? undefined : `(${m(`fb${i}`, y - 1)}+${m(`fb${i}`, y)})/2`) }));
  idx.forEach((i) => add({ key: `ag${i}`, label: `${inp.funcs[i].name}: average FTE in the centre`, fmt: 'fte', f: (y) => (y === 0 ? undefined : `${m(`ab${i}`, y)}*(1-${m('autoE', y)})*${m('delayF', y)}`) }));
  add({ key: 'abT', label: 'Average FTE before automation', fmt: 'fte', tot: true, f: (y) => (y === 0 ? undefined : sumOf('ab', y)) });
  add({ key: 'agT', label: 'Average FTE in the centre', fmt: 'fte', tot: true, f: (y) => (y === 0 ? undefined : sumOf('ag', y)) });
  add({ key: 'hires', label: 'Net new FTE added in the year', fmt: 'fte', f: (y) => (y === 0 ? undefined : `MAX(0,${m('fgT', y)}-${m('fgT', y - 1)})`) });

  sec('People cost in the centre');
  idx.forEach((i) => add({ key: `sal${i}`, label: `${inp.funcs[i].name}: salary`, fmt: 'usd', f: (y) => (y === 0 ? undefined : `${m(`ag${i}`, y)}*IF(${DR('dest')}=1,${Fn(i, 'salIN')},${Fn(i, 'salAE')})*${DR('salIdx')}*${m('wIdx', y)}`) }));
  add({ key: 'salT', label: 'Salaries', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : sumOf('sal', y)) });
  add({ key: 'bonus', label: 'Bonus', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('salT', y)}*${DR('d_bonus')}`) });
  add({ key: 'benef', label: 'Benefits and statutory costs', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('salT', y)}*${DR('d_benefits')}`) });
  add({ key: 'peopleGross', label: 'People cost before optimisation', fmt: 'usd', tot: true, sum5: true, f: (y) => (y === 0 ? undefined : `${m('salT', y)}+${m('bonus', y)}+${m('benef', y)}`) });
  add({ key: 'autoSave', label: 'Lever: automation saving (already out of the cost above)', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `IF(${m('autoE', y)}<1,${m('peopleGross', y)}*${m('autoE', y)}/(1-${m('autoE', y)}),0)`) });
  add({ key: 'pyrSave', label: 'Lever: pyramid and span saving', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('peopleGross', y)}*${L('pyr', y)}`) });
  add({ key: 't2Save', label: 'Lever: lower-cost location saving', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `(${m('peopleGross', y)}-${m('pyrSave', y)})*${L('t2', y)}*(1-${I.sc.tier2Idx})`) });
  add({ key: 'people', label: 'People cost after optimisation', fmt: 'usd', tot: true, sum5: true, f: (y) => (y === 0 ? undefined : `${m('peopleGross', y)}-${m('pyrSave', y)}-${m('t2Save', y)}`) });
  add({ key: 'cpf', label: 'People cost per average FTE', fmt: 'usd', f: (y) => (y === 0 ? undefined : `IF(${m('agT', y)}>0,${m('people', y)}/${m('agT', y)},0)`) });
  add({ key: 'attrCost', label: 'Attrition: replacement and lost productivity', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('people', y)}*${DR('attr')}*(${DR('d_recruitFee')}+${G('rampLoss')})`) });
  add({ key: 'recruit', label: 'Recruiting for new roles', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('hires', y)}*${m('cpf', y)}*${DR('d_recruitFee')}`) });
  add({ key: 'training', label: 'Training and development', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('people', y)}*${DR('d_training')}`) });
  add({ key: 'onboard', label: 'Onboarding, visas and checks', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `(${m('hires', y)}+${m('agT', y)}*${DR('attr')})*${DR('d_onboard')}*${m('wIdx', y)}`) });

  sec('Facilities');
  add({ key: 'seats', label: 'Seats', fmt: 'fte', f: (y) => (y === 0 ? undefined : `${m('agT', y)}*${G('seatRatio')}*(1-${L('seats', y)})`) });
  add({ key: 'rent', label: 'Rent and common area charges', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('seats', y)}*IF(${DR('m_cowork')}=1,${DR('d_cowork')}*${m('rIdx', y)},${DR('rent')}*${DR('d_sqftSeat')}*(1+${DR('d_cam')})*${m('rIdx', y)})`) });
  add({ key: 'util', label: 'Power, cooling and utilities', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('seats', y)}*${DR('d_utilities')}*${m('rIdx', y)}*(1-${DR('m_cowork')})`) });
  add({ key: 'house', label: 'Housekeeping and security', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('seats', y)}*${DR('d_housekeeping')}*${m('rIdx', y)}*(1-${DR('m_cowork')})`) });
  add({ key: 'land', label: 'Landscaping and grounds', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('seats', y)}*${DR('d_landscaping')}*${m('rIdx', y)}*(1-${DR('m_cowork')})`) });
  add({ key: 'cafe', label: 'Cafeteria and pantry', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('agT', y)}*${DR('d_cafeteria')}*${m('wIdx', y)}`) });
  add({ key: 'shiftW', label: 'Shift-weighted FTE', fmt: 'fte', f: (y) => (y === 0 ? undefined : idx.map((i) => `${m(`ag${i}`, y)}*${Fn(i, 'shift')}`).join('+')) });
  add({ key: 'trans', label: 'Employee transport', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('shiftW', y)}*${DR('d_transport')}*${m('wIdx', y)}`) });

  add({ key: 'seatSave', label: 'Lever: seat optimisation saving (already out of the cost above)', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `IF(${L('seats', y)}<1,(${m('rent', y)}+${m('util', y)}+${m('house', y)}+${m('land', y)})*${L('seats', y)}/(1-${L('seats', y)}),0)`) });

  sec('Technology');
  add({ key: 'techW', label: 'Technology-weighted FTE', fmt: 'fte', f: (y) => (y === 0 ? undefined : idx.map((i) => `${m(`ag${i}`, y)}*${Fn(i, 'tech')}`).join('+')) });
  add({ key: 'device', label: 'End-user devices', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('agT', y)}*${DR('d_device')}/3*${m('tIdx', y)}`) });
  add({ key: 'software', label: 'Software and licences', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('techW', y)}*${DR('d_software')}*${m('tIdx', y)}*(1-${L('vendor', y)})`) });
  add({ key: 'cloud', label: 'Cloud and compute', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('techW', y)}*${DR('d_cloud')}*${m('tIdx', y)}*(1-${L('vendor', y)})`) });
  add({ key: 'network', label: 'Network and security tooling', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('agT', y)}*${DR('d_network')}*${m('tIdx', y)}*(1-${L('vendor', y)})`) });
  add({ key: 'vendorSave', label: 'Lever: vendor and licence saving (already out of the cost above)', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `IF(${L('vendor', y)}<1,(${m('software', y)}+${m('cloud', y)}+${m('network', y)})*${L('vendor', y)}/(1-${L('vendor', y)}),0)`) });

  sec('Management and administration');
  add({ key: 'ownS', label: 'Share of leadership and admin the parent carries', fmt: 'pct', f: (y) => (y === 0 ? undefined : `IF(${m('yr', y)}>=${DR('m_ownedFrom')},1,${DR('m_ownShare')})`) });
  add({ key: 'lead', label: 'Site leadership team', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `IF(${m('agT', y)}>0,${DR('d_leadership')}*${m('ownS', y)}*${m('wIdx', y)}*(0.4+0.6*MIN(1,${m('agT', y)}/300)),0)`) });
  add({ key: 'ga', label: 'Audit, compliance, insurance and admin', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `IF(${m('agT', y)}>0,(${DR('d_legal')}+${DR('d_ga')})*${m('ownS', y)}*${m('wIdx', y)}*(0.5+0.5*MIN(1,${m('agT', y)}/300)),0)`) });
  add({ key: 'runPre', label: 'Run cost before overrun', fmt: 'usd', tot: true, sum5: true, f: (y) => (y === 0 ? undefined : ['people', 'attrCost', 'recruit', 'training', 'onboard', 'rent', 'util', 'house', 'land', 'cafe', 'trans', 'device', 'software', 'cloud', 'network', 'lead', 'ga'].map((k) => m(k, y)).join('+')) });
  add({ key: 'overrun', label: 'Scenario cost overrun', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('runPre', y)}*${DR('s_overrun')}`) });
  add({ key: 'runCost', label: 'Total run cost of the centre', fmt: 'usd', tot: true, sum5: true, f: (y) => (y === 0 ? undefined : `${m('runPre', y)}+${m('overrun', y)}`) });

  sec('Provider fees, transfer pricing and tax');
  add({ key: 'tShare', label: 'Share of cost in routine functions (vendor scope in the hybrid model)', fmt: 'pct', f: (y) => (y === 0 ? undefined : `IF(${m('salT', y)}>0,(${idx.map((i) => `${Fn(i, 'transactional')}*${m(`sal${i}`, y)}`).join('+')})/${m('salT', y)},0)`) });
  add({ key: 'markE', label: 'Provider markup that applies', fmt: 'pct', f: (y) => (y === 0 ? undefined : `IF(${m('yr', y)}<=${DR('m_feeYears')},IF(${DR('m_hybrid')}=1,${m('tShare', y)},1)*${DR('m_markup')},0)`) });
  add({ key: 'fee', label: 'Provider fee (markup on run cost)', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('runCost', y)}*${m('markE', y)}`) });
  add({ key: 'peak', label: 'Peak seats', fmt: 'fte', f: (y) => (y === 0 ? `MAX(${YC(1)}${rowOf.seats}:${YC(10)}${rowOf.seats})` : undefined) });
  add({ key: 'setupTot', label: 'Total setup capex before any provider funding', fmt: 'usd', f: (y) => (y === 0 ? `${m('peak', 0)}*(${DR('d_fitout')}*(1-0.85*${DR('m_cowork')})*(1-${DR('d_incentive')})+${DR('d_itSetup')})+${DR('d_entity')}` : undefined) });
  add({ key: 'capRec', label: 'Provider recovery of the setup capex it funded', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `IF(AND(${m('yr', y)}<=${DR('m_feeYears')},${DR('m_feeYears')}>0),(1-${DR('m_setupShare')})*$C$${rowOf.setupTot}*(1+${G('recovUplift')})/MAX(1,${DR('m_feeYears')}),0)`) });
  add({ key: 'xfer', label: 'Transfer or buy-out fee', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `IF(AND(${DR('m_transferYear')}>0,${m('yr', y)}=${DR('m_transferYear')}),${DR('m_transferMult')}*${m('fee', y)},0)`) });
  add({ key: 'ownedS', label: 'Share of the centre profit the parent group owns', fmt: 'pct', f: (y) => (y === 0 ? undefined : `IF(${m('yr', y)}>=${DR('m_ownedFrom')},IF(${DR('m_hybrid')}=1,1-${m('tShare', y)},1),0)`) });
  add({ key: 'tpTax', label: 'Group tax effect of the transfer pricing markup', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('runCost', y)}*${DR('d_tpMarkup')}*${m('ownedS', y)}*(${DR('effTax')}-${DR('o_taxRate')})`) });

  sec('Onshore baseline: what the same work costs where it sits today');
  idx.forEach((i) => add({ key: `on${i}`, label: `${inp.funcs[i].name}: onshore cost`, fmt: 'usd', f: (y) => (y === 0 ? undefined : `${m(`ab${i}`, y)}/${DR('d_fteRatio')}*(${Fn(i, 'salUS')}*${DR('o_mult')}*(1+${DR('o_bonus')}+${DR('o_burden')})+${DR('o_facilities')}+${DR('o_tech')})*${m('oIdx', y)}`) }));
  add({ key: 'onT', label: 'Onshore baseline cost', fmt: 'usd', tot: true, sum5: true, f: (y) => (y === 0 ? undefined : sumOf('on', y)) });
  add({ key: 'onCpf', label: 'Onshore cost per FTE', fmt: 'usd', f: (y) => (y === 0 ? undefined : `IF(${m('abT', y)}>0,${m('onT', y)}/(${m('abT', y)}/${DR('d_fteRatio')}),0)`) });

  sec('One-time setup and transition costs');
  add({ key: 'otEntity', label: 'Entity, licences, tax and legal setup', fmt: 'usd', f: (y) => (y === 0 ? `${DR('d_entity')}*${DR('m_setupShare')}` : undefined) });
  add({ key: 'otFit', label: 'Office fit-out', fmt: 'usd', f: (y) => (y === 0 ? `${m('peak', 0)}*${DR('d_fitout')}*(1-0.85*${DR('m_cowork')})*(1-${DR('d_incentive')})*${DR('m_setupShare')}` : undefined) });
  add({ key: 'otIt', label: 'IT and network setup', fmt: 'usd', f: (y) => (y === 0 ? `${m('peak', 0)}*${DR('d_itSetup')}*${DR('m_setupShare')}` : undefined) });
  add({ key: 'otKt', label: 'Knowledge transfer', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('hires', y)}/${DR('d_fteRatio')}*${G('kt')}*${G('displaced')}*${m('oIdx', y)}`) });
  add({ key: 'otDual', label: 'Dual running: onshore and centre teams overlap', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('hires', y)}/${DR('d_fteRatio')}*${m('onCpf', y)}*${DR('m_overlap')}/12*${G('displaced')}`) });
  add({ key: 'otSev', label: 'Severance onshore', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('hires', y)}/${DR('d_fteRatio')}*${m('onCpf', y)}*${DR('o_sevMonths')}/12*${G('displaced')}`) });
  add({ key: 'otRet', label: 'Retention bonuses onshore', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('hires', y)}/${DR('d_fteRatio')}*${m('onCpf', y)}*${G('retention')}*${G('displaced')}`) });
  add({ key: 'otBase', label: 'Setup and transition cost before programme office', fmt: 'usd', tot: true, sum5: true, f: (y) => ['otEntity', 'otFit', 'otIt', 'otKt', 'otDual', 'otSev', 'otRet'].map((k) => m(k, y)).join('+') });
  add({ key: 'otPmo', label: 'Programme office', fmt: 'usd', sum5: true, f: (y) => `${m('otBase', y)}*${G('pmo')}` });
  add({ key: 'otCont', label: 'Contingency', fmt: 'usd', sum5: true, f: (y) => `${m('otBase', y)}*${G('contingency')}` });
  add({ key: 'otProv', label: 'Provider build or transition fee', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? `${DR('m_transitionPct')}*${m('runCost', 3)}` : undefined) });
  add({ key: 'delayCost', label: 'Work still done onshore while the centre staffs up', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : `${m('onT', y)}*(1-${m('delayF', y)})`) });

  sec('Cost anatomy: seven buckets');
  add({ key: 'bPeople', label: 'People', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : ['people', 'attrCost', 'recruit', 'training', 'onboard'].map((k) => m(k, y)).join('+')) });
  add({ key: 'bFac', label: 'Facilities', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : ['rent', 'util', 'house', 'land', 'cafe', 'trans'].map((k) => m(k, y)).join('+')) });
  add({ key: 'bTech', label: 'Technology', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : ['device', 'software', 'cloud', 'network'].map((k) => m(k, y)).join('+')) });
  add({ key: 'bMgmt', label: 'Management, admin and overrun', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : ['lead', 'ga', 'overrun'].map((k) => m(k, y)).join('+')) });
  add({ key: 'bFees', label: 'Provider and transfer fees', fmt: 'usd', sum5: true, f: (y) => ['fee', 'capRec', 'xfer', 'otProv'].map((k) => m(k, y)).join('+') });
  add({ key: 'bOne', label: 'One-time setup and transition', fmt: 'usd', sum5: true, f: (y) => ['otBase', 'otPmo', 'otCont', 'delayCost'].map((k) => m(k, y)).join('+') });
  add({ key: 'bTax', label: 'Group tax effect of transfer pricing', fmt: 'usd', sum5: true, f: (y) => (y === 0 ? undefined : m('tpTax', y)) });

  sec('Business case');
  add({ key: 'gcc', label: 'Total cost of the centre option', fmt: 'usd', tot: true, sum5: true, f: (y) => ['bPeople', 'bFac', 'bTech', 'bMgmt', 'bFees', 'bOne', 'bTax'].map((k) => m(k, y)).join('+') });
  add({ key: 'base', label: 'Onshore baseline cost', fmt: 'usd', tot: true, sum5: true, f: (y) => (y === 0 ? 0 : m('onT', y)) });
  add({ key: 'net', label: 'Net saving (positive = centre is cheaper)', fmt: 'usd', tot: true, sum5: true, f: (y) => `${m('base', y)}-${m('gcc', y)}` });
  add({ key: 'cum', label: 'Cumulative net saving', fmt: 'usd', f: (y) => (y === 0 ? m('net', 0) : `${m('cum', y - 1)}+${m('net', y)}`) });
  add({ key: 'pv', label: 'Present value of net saving', fmt: 'usd', sum5: true, f: (y) => `${m('net', y)}*${m('df', y)}` });
  add({ key: 'pbf', label: 'Payback marker (99 = not yet)', fmt: 'num', f: (y) => (y === 0 ? undefined : `IF(AND(${m('cum', y)}>=0,${m('cum', y - 1)}<0),(${m('yr', y)}-1)+(0-${m('cum', y - 1)})/${m('net', y)},99)`) });
  add({ key: 'pctSave', label: 'Net saving as share of onshore baseline', fmt: 'pct', f: (y) => (y === 0 ? undefined : `IF(${m('onT', y)}>0,${m('net', y)}/${m('onT', y)},0)`) });
  add({ key: 'cpfAll', label: 'All-in run cost per FTE in the centre', fmt: 'usd', f: (y) => (y === 0 ? undefined : `IF(${m('agT', y)}>0,${m('runCost', y)}/${m('agT', y)},0)`) });

  // assign row numbers
  let r = 3;
  rows.forEach((row) => { if (row.key) rowOf[row.key] = r; r++; });

  M.set('A1', { v: 'Model: annual build-up from headcount to business case (USD)', st: 'h1' });
  M.set('A2', { v: 'Line', st: 'hdr' });
  M.set('B2', { v: 'Unit', st: 'hdr' });
  for (let y = 0; y <= 10; y++) M.set(`${YC(y)}2`, { v: `Y${y}`, st: 'hdr' });
  M.set('N2', { v: 'Y0-Y5 total', st: 'hdr' });
  r = 3;
  rows.forEach((row) => {
    if (row.sec) {
      M.set(`A${r}`, { v: row.label, st: 'sec' });
    } else {
      M.set(`A${r}`, { v: row.label, st: row.tot ? 'tot' : 'lbl' });
      M.set(`B${r}`, { v: row.unit ?? (row.fmt === 'usd' ? 'USD' : row.fmt === 'fte' ? 'FTE' : ''), st: 'note' });
      for (let y = 0; y <= 10; y++) {
        const f = row.f ? row.f(y) : undefined;
        if (f === undefined) continue;
        if (typeof f === 'number') M.set(`${YC(y)}${r}`, { v: f, fmt: row.fmt, st: 'calc' });
        else M.set(`${YC(y)}${r}`, { f, fmt: row.fmt, st: row.tot ? 'totc' : 'calc' });
      }
      if (row.sum5) M.set(`N${r}`, { f: `SUM(C${r}:H${r})`, fmt: row.fmt, st: row.tot ? 'totc' : 'calc' });
    }
    r++;
  });

  // ---------- Summary ----------
  const S = new Sheet('Summary');
  const sumRow: Record<string, number> = {};
  S.set('A1', { v: `${inp.name}: results`, st: 'h1' });
  S.set('A2', { v: 'Live formulas linked to the Model sheet. Change the Inputs sheet and this page updates.', st: 'note' });
  let sr = 4;
  const rng = (k: string, a: number, b: number): string => `Model!$${YC(a)}$${rowOf[k]}:$${YC(b)}$${rowOf[k]}`;
  const sc = (key: string, label: string, f: string, fmt: string): void => {
    S.set(`A${sr}`, { v: label, st: 'lbl' });
    S.set(`C${sr}`, { f, fmt, st: 'calc' });
    sumRow[key] = sr;
    sr++;
  };
  const head = (t: string): void => { S.set(`A${sr}`, { v: t, st: 'sec' }); sr++; };
  head('Headline');
  sc('total5', 'Total cost of the centre option, Y0 to Y5', `SUM(${rng('gcc', 0, 5)})`, 'usd');
  sc('base5', 'Onshore baseline cost, Y0 to Y5', `SUM(${rng('base', 0, 5)})`, 'usd');
  sc('net5', 'Net saving, Y0 to Y5', `${'C' + (sr - 1)}-${'C' + (sr - 2)}`, 'usd');
  sc('npv5', 'NPV of net saving, Y0 to Y5', `SUMPRODUCT(${rng('net', 0, 5)},${rng('df', 0, 5)})`, 'usd');
  sc('npv10', 'NPV of net saving, Y0 to Y10', `SUMPRODUCT(${rng('net', 0, 10)},${rng('df', 0, 10)})`, 'usd');
  sc('payback', 'Payback (years from start, 99 = beyond Y10)', `IF(MIN(${rng('cum', 0, 10)})>=0,0,MIN(${rng('pbf', 1, 10)}))`, 'num');
  sc('irr', 'IRR of net saving, Y0 to Y10', `IF(AND(MIN(${rng('net', 0, 10)})<0,MAX(${rng('net', 0, 10)})>0),IRR(${rng('net', 0, 10)}),"n/a")`, 'pct');
  sc('peakInv', 'Peak cumulative investment', `MAX(0,0-MIN(${rng('cum', 0, 10)}))`, 'usd');
  sc('fte5', 'FTE in the centre at the end of Y5', `Model!$${YC(5)}$${rowOf.fgT}`, 'fte');
  sc('y5gcc', 'Y5 cost of the centre', `Model!$${YC(5)}$${rowOf.gcc}`, 'usd');
  sc('y5base', 'Y5 onshore baseline', `Model!$${YC(5)}$${rowOf.base}`, 'usd');
  sc('y5net', 'Y5 net saving', `Model!$${YC(5)}$${rowOf.net}`, 'usd');
  sc('y5pct', 'Y5 net saving as share of baseline', `Model!$${YC(5)}$${rowOf.pctSave}`, 'pct');
  sc('y5cpf', 'Y5 run cost per FTE, centre', `Model!$${YC(5)}$${rowOf.cpfAll}`, 'usd');
  sc('y5on', 'Y5 cost per FTE, onshore', `Model!$${YC(5)}$${rowOf.onCpf}`, 'usd');
  sr++;
  head('Five-year cost anatomy (Y0 to Y5)');
  ['bPeople', 'bFac', 'bTech', 'bMgmt', 'bFees', 'bOne', 'bTax'].forEach((k) => {
    const lab = rows.find((x) => x.key === k)!.label;
    sc('a_' + k, lab, `SUM(${rng(k, 0, 5)})`, 'usd');
  });
  sr++;
  head('Function economics at Y5 (USD per role per year; centre cost includes the FTE ratio)');
  S.set(`A${sr}`, { v: 'Function', st: 'hdr' });
  S.set(`C${sr}`, { v: 'FTE in centre', st: 'hdr' });
  S.set(`D${sr}`, { v: 'Centre cost per role delivered', st: 'hdr' });
  S.set(`E${sr}`, { v: 'Onshore cost per role', st: 'hdr' });
  S.set(`F${sr}`, { v: 'Saving', st: 'hdr' });
  sr++;
  const y5 = YC(5);
  idx.forEach((i) => {
    sumRow['fn' + i] = sr;
    S.set(`A${sr}`, { v: inp.funcs[i].name, st: 'lbl' });
    S.set(`C${sr}`, { f: `Model!${y5}${rowOf[`ag${i}`]}`, fmt: 'fte', st: 'calc' });
    S.set(`D${sr}`, { f: `IF(Model!${y5}${rowOf[`ag${i}`]}>0,(Model!${y5}${rowOf[`sal${i}`]}*(1+${DR('d_bonus')}+${DR('d_benefits')})/Model!${y5}${rowOf[`ag${i}`]}+(Model!${y5}${rowOf.runCost}-Model!${y5}${rowOf.peopleGross})/Model!${y5}${rowOf.agT})*${DR('d_fteRatio')},0)`, fmt: 'usd', st: 'calc' });
    S.set(`E${sr}`, { f: `IF(Model!${y5}${rowOf[`ab${i}`]}>0,Model!${y5}${rowOf[`on${i}`]}/(Model!${y5}${rowOf[`ab${i}`]}/${DR('d_fteRatio')}),0)`, fmt: 'usd', st: 'calc' });
    S.set(`F${sr}`, { f: `IF(E${sr}>0,1-D${sr}/E${sr},0)`, fmt: 'pct', st: 'calc' });
    sr++;
  });

  const book: Book = { Inputs: I.sh, Drivers: D, Model: M, Summary: S };
  return { book, rowOf, drRow, sumRow, fnKeys: inp.funcs.map((f) => f.id) };
}
