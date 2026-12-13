import ExcelJS from 'exceljs';
import { BUCKETS, attrVsDelay, compareAll, compareCities, insights, run, scenarioTable, tornado, wageVsScale } from '../model/engine';
import type { Cell } from '../model/grid';
import { splitA } from '../model/grid';
import { COUNTRY_NOTES, KPI_GOVERNANCE, LIMITS, STATUTORY, STATUTORY_INTRO } from '../model/content';
import { SENS_LABEL, STATUS_LABEL, checkAll, effSens } from '../model/compliance';
import type { Inputs } from '../model/types';
import { safeName, saveBlob } from '../utils/download';

const NAVY = 'FF0B2545', GOLD = 'FFC9A227', LIGHT = 'FFE8EDF3', INPUT = 'FFFFF9E0', WHITE = 'FFFFFFFF';
const FONT = 'Arial';

const NF: Record<string, string> = {
  usd: '#,##0;(#,##0);"-"',
  pct: '0.0%',
  int: '0',
  num: '#,##0.0;(#,##0.0);"-"',
  x: '0.00',
  x4: '0.0000',
  fte: '#,##0',
  text: '@',
};

function style(c: ExcelJS.Cell, cell: Cell): void {
  const st = cell.st ?? '';
  const base: Partial<ExcelJS.Font> = { name: FONT, size: 10 };
  const fm = cell.fmt ? NF[cell.fmt] : undefined;
  if (fm) c.numFmt = fm;
  if (st === 'h1') { c.font = { ...base, size: 14, bold: true, color: { argb: NAVY } }; return; }
  if (st === 'note') { c.font = { ...base, italic: true, size: 9, color: { argb: 'FF64748B' } }; return; }
  if (st === 'sec') { c.font = { ...base, bold: true, color: { argb: WHITE } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; return; }
  if (st === 'hdr') { c.font = { ...base, bold: true, color: { argb: NAVY } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT } }; c.alignment = { horizontal: 'center', wrapText: true }; return; }
  if (st === 'lbl') { c.font = base; return; }
  if (st === 'tot') { c.font = { ...base, bold: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; return; }
  if (st === 'in') {
    c.font = { ...base, color: { argb: 'FF0000FF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: INPUT } };
    if (cell.fmt === 'text') c.alignment = { horizontal: 'left' };
    return;
  }
  if (cell.f) {
    const link = /^[A-Za-z]+!\$?[A-Z]+\$?\d+$/.test(cell.f);
    const bold = st === 'totc';
    c.font = { ...base, bold, color: { argb: link ? 'FF008000' : 'FF000000' } };
    if (bold) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    return;
  }
  c.font = base;
}

function band(ws: ExcelJS.Worksheet, row: number, c1: number, c2: number): void {
  for (let c = c1; c <= c2; c++) {
    const cell = ws.getCell(row, c);
    if (!cell.fill || (cell.fill as ExcelJS.FillPattern).pattern !== 'solid') cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  }
}

function table(ws: ExcelJS.Worksheet, r0: number, head: string[], rows: (string | number)[][], fmts: (string | undefined)[]): number {
  head.forEach((h, i) => {
    const c = ws.getCell(r0, i + 1);
    c.value = h;
    c.font = { name: FONT, size: 10, bold: true, color: { argb: NAVY } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT } };
    c.alignment = { horizontal: i === 0 ? 'left' : 'center', wrapText: true };
  });
  rows.forEach((row, ri) => row.forEach((v, ci) => {
    const c = ws.getCell(r0 + 1 + ri, ci + 1);
    c.value = v;
    c.font = { name: FONT, size: 10 };
    if (typeof v === 'number' && fmts[ci]) c.numFmt = NF[fmts[ci]!];
  }));
  return r0 + rows.length + 2;
}

export async function buildWorkbook(inputs: Inputs, cache = true): Promise<ExcelJS.Workbook> {
  const res = run(inputs);
  const cmp = compareAll(inputs);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'GCC FP&A Studio';
  wb.calcProperties.fullCalcOnLoad = true;

  const order: [string, string][] = [['Summary', 'Summary'], ['Inputs', 'Inputs'], ['Drivers', 'Drivers'], ['Model', 'Model']];

  // ---- Read me ----
  const rm = wb.addWorksheet('Read me', { views: [{ showGridLines: false }] });
  rm.getColumn(1).width = 110;
  const rmLines: [string, string][] = [
    ['h1', `GCC FP&A Studio: ${inputs.name}`],
    ['p', `Destination: ${inputs.dests[inputs.dest - 1].name}. Operating model: ${inputs.models[inputs.model - 1].name}. Scenario: ${inputs.scenarios[inputs.scenario - 1].name}. All money in USD.`],
    ['p', ''],
    ['b', 'How to use this workbook'],
    ['p', '1. Inputs: change the blue cells. The four selections at the top use drop-down numbers (destination, origin, model, scenario).'],
    ['p', '2. Drivers: the values picked for your destination, city, model and scenario. Do not type here.'],
    ['p', '3. Model: the year-by-year build, from headcount to cost to business case. Y0 is the set-up year.'],
    ['p', '4. Summary: headline results, five-year cost anatomy and cost per role by function.'],
    ['p', '5. Compare, Sensitivity and Scenarios: values from the app engine at the time of export. They do not recalculate in Excel.'],
    ['p', ''],
    ['b', 'Colour code'],
    ['p', 'Blue on yellow: input you can change. Black: formula. Green: link to another sheet.'],
    ['p', ''],
    ['b', 'What this model does not do'],
    ...LIMITS.map((l): [string, string] => ['p', '• ' + l]),
  ];
  rmLines.forEach(([t, v], i) => {
    const c = rm.getCell(i + 1, 1);
    c.value = v;
    c.alignment = { wrapText: true, vertical: 'top' };
    c.font = t === 'h1' ? { name: FONT, size: 16, bold: true, color: { argb: NAVY } } : t === 'b' ? { name: FONT, size: 11, bold: true, color: { argb: NAVY } } : { name: FONT, size: 10 };
  });

  // ---- Live sheets ----
  for (const [key, title] of order) {
    const sh = res.built.book[key];
    const ws = wb.addWorksheet(title, { views: [{ showGridLines: false }] });
    let maxC = 3, maxR = 1;
    sh.cells.forEach((cell, addr) => {
      const { c, r } = splitA(addr);
      maxC = Math.max(maxC, c); maxR = Math.max(maxR, r);
      const x = ws.getCell(r, c);
      if (cell.f) {
        const result = res.ev.get(key, addr);
        x.value = { formula: cell.f, result: !cache || result === null ? undefined : (result as number | string) } as ExcelJS.CellFormulaValue;
      } else if (cell.v !== undefined && cell.v !== null) {
        x.value = cell.v;
      }
      style(x, cell);
    });
    // section bands span the full width
    sh.cells.forEach((cell, addr) => { if (cell.st === 'sec') band(ws, splitA(addr).r, 1, Math.min(maxC, 14)); });
    ws.getColumn(1).width = key === 'Model' ? 58 : 52;
    ws.getColumn(2).width = key === 'Model' ? 8 : 14;
    for (let c = 3; c <= Math.max(maxC, 14); c++) ws.getColumn(c).width = key === 'Inputs' || key === 'Drivers' ? 15 : 13;
    if (key === 'Model') ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 2, showGridLines: false }];
    if (key === 'Summary') ws.getColumn(3).width = 18;
    if (key === 'Inputs') {
      ws.views = [{ state: 'frozen', ySplit: 2, showGridLines: false }];
      const lists: [string, string][] = [['Destination (1 India', '1,2'], ['Where the work sits', '1,2,3,4,5'], ['Operating model (1', '1,2,3,4,5,6,7'], ['Scenario (1', '1,2,3']];
      for (let r = 1; r <= maxR; r++) {
        const a = ws.getCell(r, 1).value;
        if (typeof a !== 'string') continue;
        const hit = lists.find(([p]) => a.startsWith(p));
        if (hit) ws.getCell(r, 3).dataValidation = { type: 'list', allowBlank: false, formulae: [`"${hit[1]}"`] };
      }
    }
    void maxR;
  }

  // ---- Compare ----
  const cp = wb.addWorksheet('Compare', { views: [{ showGridLines: false }] });
  cp.getColumn(1).width = 44; for (let c = 2; c <= 10; c++) cp.getColumn(c).width = 15;
  cp.getCell(1, 1).value = 'Operating models and destinations compared (values from the app engine at export)';
  cp.getCell(1, 1).font = { name: FONT, size: 14, bold: true, color: { argb: NAVY } };
  let r = 3;
  for (const d of [1, 2]) {
    cp.getCell(r, 1).value = inputs.dests[d - 1].name; cp.getCell(r, 1).font = { name: FONT, bold: true, size: 11, color: { argb: NAVY } }; r++;
    r = table(cp, r, ['Operating model', 'NPV Y0-Y5', 'NPV Y0-Y10', 'Payback (years)', 'Peak investment', 'Net saving Y0-Y5', 'Y5 saving %', 'Y5 cost per FTE', 'Score (out of 5)'],
      cmp.filter((m) => m.dest === d).sort((a, b) => b.score - a.score).map((m) => [m.name, m.npv5, m.npv10, m.payback >= 99 ? 99 : m.payback, m.peakInv, m.net5, m.y5pct, m.y5cpf, m.score]),
      [undefined, 'usd', 'usd', 'num', 'usd', 'usd', 'pct', 'usd', 'x']);
  }
  for (const d of [1, 2]) {
    cp.getCell(r, 1).value = `${inputs.dests[d - 1].name}: cities and zones (same model and scenario)`; cp.getCell(r, 1).font = { name: FONT, bold: true, size: 11, color: { argb: NAVY } }; r++;
    r = table(cp, r, ['Location', 'NPV Y0-Y5', 'Cost per FTE Y5', 'Y5 saving %', 'Rent USD per sq ft', 'Tax on centre profit', 'Talent (1-10)'],
      compareCities(inputs, d).map((c) => [c.name, c.npv5, c.cpf, c.y5pct, c.rent, c.tax, c.talent]), [undefined, 'usd', 'usd', 'pct', 'num', 'pct', 'int']);
  }

  // ---- Sensitivity ----
  const se = wb.addWorksheet('Sensitivity', { views: [{ showGridLines: false }] });
  se.getColumn(1).width = 40; for (let c = 2; c <= 9; c++) se.getColumn(c).width = 15;
  se.getCell(1, 1).value = 'Scenarios and sensitivities (values from the app engine at export)';
  se.getCell(1, 1).font = { name: FONT, size: 14, bold: true, color: { argb: NAVY } };
  r = 3;
  r = table(se, r, ['Scenario', 'Net saving Y0-Y5', 'NPV Y0-Y5', 'Payback (years)', 'Peak investment', 'Y5 saving %'],
    scenarioTable(inputs).map((s) => [s.name, s.m.net5, s.m.npv5, s.m.payback >= 99 ? 99 : s.m.payback, s.m.peakInv, s.m.y5pct]), [undefined, 'usd', 'usd', 'num', 'usd', 'pct']);
  for (const g of [wageVsScale(inputs), attrVsDelay(inputs)]) {
    se.getCell(r, 1).value = `${g.title}: NPV Y0-Y5 (rows ${g.yLabel}, columns ${g.xLabel})`; se.getCell(r, 1).font = { name: FONT, bold: true, size: 11, color: { argb: NAVY } }; r++;
    r = table(se, r, ['', ...g.xs], g.ys.map((y, i) => [y, ...g.v[i]]), [undefined, ...g.xs.map(() => 'usd')]);
  }
  se.getCell(r, 1).value = 'Tornado: change in NPV Y0-Y5 when each driver moves'; se.getCell(r, 1).font = { name: FONT, bold: true, size: 11, color: { argb: NAVY } }; r++;
  table(se, r, ['Driver', 'Down case', 'Change in NPV', 'Up case', 'Change in NPV'], tornado(inputs).map((t) => [t.label, t.lowTag, t.low, t.highTag, t.high]), [undefined, undefined, 'usd', undefined, 'usd']);

  // ---- Compliance screen ----
  const cs = wb.addWorksheet('Compliance screen', { views: [{ showGridLines: false }] });
  cs.getColumn(1).width = 30; for (let c = 2; c <= 12; c++) cs.getColumn(c).width = 16;
  cs.getCell(1, 1).value = 'Compliance screen: operating model suitability by function (rule of thumb, not legal advice)';
  cs.getCell(1, 1).font = { name: FONT, size: 14, bold: true, color: { argb: NAVY } };
  cs.getCell(2, 1).value = `Regulated industry: ${inputs.g.regulated ? 'yes (every function raised one level)' : 'no'}. Models not advised are ${inputs.g.screen ? 'left out of' : 'still included in'} the recommendation. Costs are not changed by this screen.`;
  cs.getCell(2, 1).font = { name: FONT, size: 10, italic: true };
  const chk = checkAll(inputs);
  const fitTxt = { ok: 'Suitable', caution: 'Use with care', no: 'Not advised' } as const;
  const csRows = inputs.funcs.map((f, i) => ({ f, i })).filter((x) => x.f.target > 0).map(({ f, i }) => [f.name, Math.round(f.target * inputs.g.scale), SENS_LABEL[effSens(inputs, i)], ...chk.map((c) => fitTxt[c.items.find((x) => x.id === f.id)?.fit ?? 'ok'])]);
  let cr = table(cs, 4, ['Function', 'FTE', 'Sensitivity', ...inputs.models.map((m) => m.name.split(' (')[0])], csRows, [undefined, 'int', undefined, ...chk.map(() => undefined)]);
  cs.getCell(cr, 1).value = 'Overall for this scope'; cs.getCell(cr, 1).font = { name: FONT, bold: true };
  chk.forEach((c, k) => { cs.getCell(cr, 4 + k).value = STATUS_LABEL[c.status]; cs.getCell(cr, 4 + k).font = { name: FONT, bold: true }; });
  cr += 2;
  chk.forEach((c) => { cs.getCell(cr, 1).value = `${c.name}: ${c.summary}`; cs.getCell(cr, 1).font = { name: FONT, size: 10 }; cr++; });

  // ---- Notes ----
  const nt = wb.addWorksheet('Notes and sources', { views: [{ showGridLines: false }] });
  nt.getColumn(1).width = 120;
  const ins = insights(inputs, res, cmp);
  const notes: [string, string][] = [
    ['h', 'Reading of this case'], ['p', ins.headline], ...ins.bullets.map((b): [string, string] => ['p', '• ' + b]), ['p', 'Recommendation: ' + ins.recommendation], ['p', ''],
    ['h', 'India notes'], ...COUNTRY_NOTES.IN.points.map((p): [string, string] => ['p', '• ' + p]), ['p', ''],
    ['h', 'UAE notes'], ...COUNTRY_NOTES.AE.points.map((p): [string, string] => ['p', '• ' + p]), ['p', ''],
    ['h', 'Labour law, statutory and regulatory: what is approximated and what is not modelled'], ['p', STATUTORY_INTRO],
    ...STATUTORY.flatMap((b): [string, string][] => [['h', b.title], ...b.approximated.map((x): [string, string] => ['p', '• Approximated: ' + x]), ...b.notModelled.map((x): [string, string] => ['p', '• Not modelled: ' + x])]), ['p', ''],
    ['h', 'What to track after launch'], ...KPI_GOVERNANCE.map((k): [string, string] => ['p', `• ${k.k}: ${k.why}`]), ['p', ''],
    ['h', 'Sources for default assumptions'],
    ['p', '• Defaults are indicative ranges drawn from public GCC and shared-services market commentary (build timelines, talent share of cost, Tier-2 savings), India and UAE tax authority guidance and published salary surveys.'],
    ['p', '• They are starting points. Replace them with your own quotes, leases, payroll data and tax advice before a decision.'],
    ['p', `• ${BUCKETS.length} cost buckets: ${BUCKETS.map((b) => b.label).join(', ')}.`],
  ];
  notes.forEach(([t, v], i) => {
    const c = nt.getCell(i + 1, 1);
    c.value = v; c.alignment = { wrapText: true, vertical: 'top' };
    c.font = t === 'h' ? { name: FONT, size: 12, bold: true, color: { argb: NAVY } } : { name: FONT, size: 10 };
  });

  // tab colours and order
  ['Summary', 'Inputs'].forEach((n) => { wb.getWorksheet(n)!.properties.tabColor = { argb: GOLD }; });
  wb.worksheets.sort((a, b) => ['Read me', 'Summary', 'Inputs', 'Drivers', 'Model', 'Compare', 'Compliance screen', 'Sensitivity', 'Notes and sources'].indexOf(a.name) - ['Read me', 'Summary', 'Inputs', 'Drivers', 'Model', 'Compare', 'Compliance screen', 'Sensitivity', 'Notes and sources'].indexOf(b.name));
  return wb;
}

export async function downloadExcel(inputs: Inputs): Promise<void> {
  const wb = await buildWorkbook(inputs);
  const buf = await wb.xlsx.writeBuffer();
  saveBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), safeName(`GCC FPA Studio ${inputs.name}`) + '.xlsx');
}
