import PptxGenJS from 'pptxgenjs';
import { BUCKETS, attrVsDelay, compareAll, compareCities, insights, leverBars, payTxt, run, scenarioTable, tornado, usdM, wageVsScale } from '../model/engine';
import { COUNTRY_NOTES, FUNCTION_INFO, KPI_GOVERNANCE, LIMITS, LINE_GROUPS, MODEL_INFO, STATUTORY, STATUTORY_INTRO } from '../model/content';
import { SENS_LABEL, STATUS_LABEL, checkAll, effSens } from '../model/compliance';
import type { Inputs } from '../model/types';
import { safeName, saveBlob } from '../utils/download';

const NAVY = '0B2545', GOLD = 'C9A227', SLATE = '334155', MUTE = '64748B', LIGHT = 'E8EDF3', PALE = 'F6F8FB', BLUE = '4F7CAC', WHITE = 'FFFFFF';
const FONT = 'Calibri';
const W = 13.33, H = 7.5;
const pc0 = (v: number): string => (v * 100).toFixed(0) + '%';

export async function buildDeck(inp: Inputs): Promise<PptxGenJS> {
  const res = run(inp);
  const cmp = compareAll(inp);
  const ins = insights(inp, res, cmp);
  const sc = res.sc;
  const dest = inp.dests[inp.dest - 1];
  const model = inp.models[inp.model - 1];
  const scen = inp.scenarios[inp.scenario - 1];
  const city = inp.cities[(inp.dest - 1) * 7 + inp.picks[inp.dest - 1].c1 - 1];
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = `GCC FP&A Studio: ${inp.name}`;
  let n = 0;

  const frame = (title: string, kicker?: string): PptxGenJS.Slide => {
    const s = pptx.addSlide();
    n++;
    s.background = { color: WHITE };
    s.addShape('rect', { x: 0, y: 0, w: 0.18, h: H, fill: { color: NAVY }, line: { color: NAVY } });
    if (kicker) s.addText(kicker.toUpperCase(), { x: 0.6, y: 0.3, w: 9, h: 0.3, fontFace: FONT, fontSize: 11, bold: true, color: GOLD, charSpacing: 2 });
    s.addText(title, { x: 0.6, y: 0.55, w: 12.1, h: 0.9, fontFace: FONT, fontSize: 24, bold: true, color: NAVY, valign: 'top' });
    s.addText(`GCC FP&A Studio  |  ${inp.name}`, { x: 0.6, y: 7.05, w: 8, h: 0.3, fontFace: FONT, fontSize: 9, color: MUTE });
    s.addText(String(n), { x: 12.3, y: 7.05, w: 0.5, h: 0.3, fontFace: FONT, fontSize: 9, color: MUTE, align: 'right' });
    return s;
  };
  const bullets = (s: PptxGenJS.Slide, items: string[], x: number, y: number, w: number, h: number, size = 14): void => {
    s.addText(items.map((t) => ({ text: t, options: { bullet: { indent: 16 }, breakLine: true, paraSpaceAfter: 6 } })), { x, y, w, h, fontFace: FONT, fontSize: size, color: SLATE, valign: 'top' });
  };
  const kpi = (s: PptxGenJS.Slide, x: number, y: number, w: number, label: string, val: string, sub?: string): void => {
    s.addShape('rect', { x, y, w, h: 1.25, fill: { color: PALE }, line: { color: LIGHT } });
    s.addShape('rect', { x, y, w: 0.07, h: 1.25, fill: { color: GOLD }, line: { color: GOLD } });
    s.addText(label, { x: x + 0.2, y: y + 0.08, w: w - 0.3, h: 0.3, fontFace: FONT, fontSize: 10, color: MUTE });
    s.addText(val, { x: x + 0.2, y: y + 0.35, w: w - 0.3, h: 0.5, fontFace: FONT, fontSize: 24, bold: true, color: NAVY });
    if (sub) s.addText(sub, { x: x + 0.2, y: y + 0.85, w: w - 0.3, h: 0.3, fontFace: FONT, fontSize: 9, color: MUTE });
  };
  type Row = (string | number)[];
  const tbl = (s: PptxGenJS.Slide, head: string[], rows: Row[], x: number, y: number, w: number, colW?: number[], size = 10.5, rowH = 0.3): void => {
    const hd = head.map((h, i) => ({ text: h, options: { bold: true, color: WHITE, fill: { color: NAVY }, align: (i === 0 ? 'left' : 'center') as 'left' | 'center', fontFace: FONT, fontSize: size } }));
    const body = rows.map((r, ri) => r.map((c, i) => ({ text: String(c), options: { color: SLATE, fill: { color: ri % 2 ? PALE : WHITE }, align: (i === 0 ? 'left' : 'center') as 'left' | 'center', fontFace: FONT, fontSize: size } })));
    s.addTable([hd, ...body], { x, y, w, colW, border: { type: 'solid', color: LIGHT, pt: 0.5 }, rowH, margin: [0.03, 0.08, 0.03, 0.08] });
  };
  const note = (s: PptxGenJS.Slide, t: string): void => { s.addText(t, { x: 0.6, y: 6.7, w: 12, h: 0.3, fontFace: FONT, fontSize: 9, italic: true, color: MUTE }); };
  const yl = res.years.map((y) => 'Y' + y);
  const fmtAx = '#,##0.0,,"M"';
  const chartBase = { catAxisLabelFontSize: 10, valAxisLabelFontSize: 10, catAxisLabelFontFace: FONT, valAxisLabelFontFace: FONT, legendFontSize: 10, legendFontFace: FONT, valGridLine: { color: LIGHT, size: 0.5 } } as const;

  // 1 title
  {
    const s = pptx.addSlide(); n++;
    s.background = { color: NAVY };
    s.addShape('rect', { x: 0.7, y: 2.2, w: 1.2, h: 0.08, fill: { color: GOLD }, line: { color: GOLD } });
    s.addText(inp.name, { x: 0.7, y: 2.4, w: 11.5, h: 1.2, fontFace: FONT, fontSize: 38, bold: true, color: WHITE });
    s.addText('Global capability centre: cost anatomy, business case and operating model choice', { x: 0.7, y: 3.6, w: 11.5, h: 0.6, fontFace: FONT, fontSize: 18, color: 'CBD5E1' });
    s.addText(`${dest.name}  |  ${city.name}  |  ${model.name}  |  ${scen.name} case`, { x: 0.7, y: 4.4, w: 11.5, h: 0.4, fontFace: FONT, fontSize: 14, color: GOLD });
    s.addText('Generated by GCC FP&A Studio from the model results. Indicative planning estimates.', { x: 0.7, y: 6.6, w: 11.5, h: 0.3, fontFace: FONT, fontSize: 10, color: '94A3B8' });
  }

  // 2 executive summary
  {
    const s = frame(ins.headline, 'Executive summary');
    kpi(s, 0.6, 1.6, 2.35, 'Net saving, Y0 to Y5', usdM(Number(sc.net5)), `on ${usdM(Number(sc.base5))} baseline`);
    kpi(s, 3.1, 1.6, 2.35, 'NPV, Y0 to Y5', usdM(Number(sc.npv5)), `to Y10: ${usdM(Number(sc.npv10))}`);
    kpi(s, 5.6, 1.6, 2.35, 'Payback', payTxt(Number(sc.payback)), `peak investment ${usdM(Number(sc.peakInv))}`);
    kpi(s, 8.1, 1.6, 2.35, 'Run-rate saving, Y5', pc0(Number(sc.y5pct)), `${usdM(Number(sc.y5net))} a year`);
    kpi(s, 10.6, 1.6, 2.15, 'FTE at Y5', Number(sc.fte5).toFixed(0), `${usdM(Number(sc.y5cpf))} per FTE vs ${usdM(Number(sc.y5on))} onshore`);
    bullets(s, ins.bullets, 0.6, 3.1, 12.1, 2.6, 14);
    s.addShape('rect', { x: 0.6, y: 5.7, w: 12.1, h: 0.85, fill: { color: PALE }, line: { color: LIGHT } });
    s.addText([{ text: 'Recommendation. ', options: { bold: true, color: NAVY } }, { text: ins.recommendation, options: { color: SLATE } }], { x: 0.75, y: 5.72, w: 11.8, h: 0.8, fontFace: FONT, fontSize: 12, valign: 'middle' });
  }

  // 3 scope and assumptions
  {
    const s = frame('What moves, where to, and on what basis', 'Scope and assumptions');
    const f = inp.funcs.filter((x) => x.target > 0);
    tbl(s, ['Function', 'Target FTE', 'Reached by Y1', 'Y2', 'Y3'], f.map((x) => [x.name, x.target, pc0(x.ramp[0]), pc0(x.ramp[1]), pc0(x.ramp[2])]), 0.6, 1.6, 7, [3, 1.2, 1.3, 0.75, 0.75]);
    const o = inp.origins[inp.origin - 1];
    bullets(s, [
      `Destination: ${dest.name}, primary city ${city.name}`,
      `Work sits today in: ${o.name}`,
      `Operating model: ${model.name}`,
      `Scenario: ${scen.name}`,
      `Wage inflation ${pc0(dest.wageInfl)}, attrition ${pc0(dest.attr)} a year`,
      `Discount rate ${pc0(inp.g.discount)}`,
      'All money in USD. Years 0 to 10, with Y0 as the set-up year',
    ], 8.0, 1.6, 4.8, 4.5, 13);
  }

  // 4 operating model landscape
  {
    const s = frame('Seven ways to set up a centre', 'Operating model landscape');
    tbl(s, ['Model', 'What it is', 'Best fit', 'Watch'], inp.models.map((m, i) => [m.name, MODEL_INFO[i].what, MODEL_INFO[i].fits, MODEL_INFO[i].watch]), 0.6, 1.5, 12.1, [1.9, 3.5, 3.4, 3.3], 8.5);
  }

  // 5 cost anatomy chart
  {
    const s = frame(`${usdM(Number(sc.total5))} over five years, and where it goes`, 'Cost anatomy');
    const act = BUCKETS.filter((b) => res.s(b.k).some((v) => Math.abs(v) > 1));
    s.addChart('bar', act.map((b) => ({ name: b.label, labels: yl.slice(0, 11), values: res.s(b.k) })), { x: 0.5, y: 1.5, w: 8, h: 5, barDir: 'col', barGrouping: 'stacked', chartColors: act.map((b) => b.color.replace('#', '')), showLegend: true, legendPos: 'b', valAxisLabelFormatCode: fmtAx, ...chartBase });
    const p = res.anatomy5.filter((a) => a.v > 0);
    s.addChart('doughnut', [{ name: 'Y0 to Y5', labels: p.map((a) => a.label), values: p.map((a) => a.v) }], { x: 8.6, y: 1.5, w: 4.2, h: 3.4, holeSize: 55, chartColors: p.map((a) => a.color.replace('#', '')), showLegend: false, dataLabelFormatCode: '0%', showPercent: true, dataLabelFontSize: 9, dataLabelColor: WHITE });
    const tot = p.reduce((a, b) => a + b.v, 0) || 1;
    tbl(s, ['Bucket', 'Y0 to Y5', 'Share'], p.map((a) => [a.label, usdM(a.v), pc0(a.v / tot)]), 8.6, 4.9, 4.2, [2.3, 1, 0.9], 9);
  }

  // 6 cost anatomy table
  {
    const s = frame('Every cost line, years 1 to 5', 'Cost anatomy: line items');
    const total5 = res.s('gcc').slice(0, 6).reduce((a, b) => a + b, 0) || 1;
    const sum5 = (k: string): number => res.s(k).slice(0, 6).reduce((a, b) => a + b, 0);
    const rows: Row[] = [];
    LINE_GROUPS.forEach((g) => {
      const sg = (k: string): number => (k === 'pyrSave' || k === 't2Save' ? -1 : 1);
      const gt = g.items.reduce((a, [k]) => a + sg(k) * sum5(k), 0);
      rows.push([g.title.toUpperCase(), '', '', '', usdM(gt), pc0(gt / total5)]);
    });
    tbl(s, ['Bucket', 'Y1', 'Y3', 'Y5', 'Y0 to Y5', 'Share'], rows.map((r, i) => {
      const g = LINE_GROUPS[i];
      const f = (y: number): string => usdM(g.items.reduce((a, [k]) => a + (k === 'pyrSave' || k === 't2Save' ? -1 : 1) * res.s(k)[y], 0));
      return [r[0], f(1), f(3), f(5), r[4], r[5]];
    }), 0.6, 1.5, 6.2, [2.4, 0.75, 0.75, 0.75, 0.85, 0.7], 10);
    // top lines
    const lines: [string, number][] = [];
    LINE_GROUPS.forEach((g) => g.items.forEach(([k, l]) => lines.push([l, (k === 'pyrSave' || k === 't2Save' ? -1 : 1) * sum5(k)])));
    lines.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    tbl(s, ['Ten largest lines', 'Y0 to Y5', 'Share'], lines.slice(0, 10).map(([l, v]) => [l, usdM(v), pc0(v / total5)]), 7.1, 1.5, 5.6, [3.4, 1.2, 1], 10);
    note(s, 'Levers shown as negative cost inside People. The full line-by-line schedule, years 0 to 10, is in the Excel model.');
  }

  // 7 deep dive
  {
    const s = frame('People, buildings and technology: what sits inside each', 'Cost anatomy: deep dive');
    const sum5 = (k: string): number => res.s(k).slice(0, 6).reduce((a, b) => a + b, 0);
    const y5run = res.s('runCost')[5] || 1;
    const col = (x: number, title: string, keys: [string, string][], text: string): void => {
      s.addShape('rect', { x, y: 1.5, w: 3.95, h: 5, fill: { color: PALE }, line: { color: LIGHT } });
      s.addText(title, { x: x + 0.15, y: 1.55, w: 3.7, h: 0.4, fontFace: FONT, fontSize: 15, bold: true, color: NAVY });
      s.addText(keys.map(([l, k]) => ({ text: `${l}: ${usdM(sum5(k))}`, options: { bullet: { indent: 12 }, breakLine: true } })), { x: x + 0.15, y: 2, w: 3.7, h: 2.5, fontFace: FONT, fontSize: 11, color: SLATE, valign: 'top' });
      s.addText(`Share of Y5 run cost: ${pc0(keys.reduce((a, [, k]) => a + res.s(k)[5], 0) / y5run)}`, { x: x + 0.15, y: 4.2, w: 3.7, h: 0.35, fontFace: FONT, fontSize: 12, bold: true, color: NAVY });
      s.addText(text, { x: x + 0.15, y: 4.65, w: 3.7, h: 1.9, fontFace: FONT, fontSize: 10.5, italic: true, color: MUTE, valign: 'top' });
    };
    col(0.6, 'People', [['Salaries', 'salT'], ['Bonus', 'bonus'], ['Benefits and statutory', 'benef'], ['Attrition replacement', 'attrCost'], ['Recruiting', 'recruit'], ['Training', 'training'], ['Onboarding and visas', 'onboard']], 'Usually 60 to 70% of run cost. Wage inflation, attrition and the mix of junior and senior roles decide the result.');
    col(4.7, 'Facilities', [['Rent', 'rent'], ['Power and utilities', 'util'], ['Housekeeping and security', 'house'], ['Landscaping and grounds', 'land'], ['Cafeteria and pantry', 'cafe'], ['Employee transport', 'trans']], 'Market ranges of 11 to 18% include fit-out and depreciation. Here fit-out sits under one-time costs, so run cost looks lower. Landscaping, canteen and transport add up on campus sites.');
    col(8.8, 'Technology', [['End-user devices', 'device'], ['Software and licences', 'software'], ['Cloud and compute', 'cloud'], ['Network and security', 'network']], 'Usually 8 to 12%. Rises with data and AI work. Vendor consolidation is the main lever.');
  }

  // 8 functions
  {
    const s = frame('Each function moves differently', 'Function buckets');
    const act = res.fn.map((f, i) => ({ ...f, id: inp.funcs[i].id })).filter((f) => f.fte > 0);
    s.addChart('bar', [{ name: 'Onshore', labels: act.map((f) => f.name), values: act.map((f) => f.onshore) }, { name: 'Centre', labels: act.map((f) => f.name), values: act.map((f) => f.allIn) }], { x: 0.5, y: 1.5, w: 6.2, h: 5, barDir: 'bar', chartColors: ['94A3B8', NAVY], showLegend: true, legendPos: 'b', valAxisLabelFormatCode: '#,##0,"K"', ...chartBase });
    tbl(s, ['Function', 'What moves', 'Saving Y5'], act.map((f) => [f.name, FUNCTION_INFO[f.id].moves, pc0(f.saving)]), 6.9, 1.5, 5.9, [1.6, 3.5, 0.8], 8.5);
    note(s, 'Cost per role delivered in Y5 includes facilities, technology and management, and the number of centre FTE needed per onshore FTE.');
  }

  // 9 location
  {
    const s = frame(`Location: ${dest.name} cities and zones compared`, 'Location strategy');
    const rows = compareCities(inp, inp.dest);
    s.addChart('bar', [{ name: 'NPV Y0 to Y5', labels: rows.map((r) => r.name.split(' (')[0]), values: rows.map((r) => r.npv5) }], { x: 0.5, y: 1.5, w: 6.4, h: 5, barDir: 'bar', chartColors: [NAVY], showLegend: false, valAxisLabelFormatCode: fmtAx, ...chartBase });
    tbl(s, ['Location', 'Cost per FTE', 'Saving Y5', 'Tax', 'Talent'], rows.map((r) => [r.name.split(' (')[0], usdM(r.cpf), pc0(r.y5pct), (r.tax * 100).toFixed(1) + '%', r.talent + '/10']), 7.1, 1.5, 5.7, [2, 1.1, 0.9, 0.8, 0.9], 9.5);
    note(s, 'Same headcount, model and scenario. Only the location changes. Talent depth is a 1 to 10 judgement and not part of cost.');
  }

  // 10 transition
  {
    const s = frame('Transition: how the centre ramps and what it costs to get there', 'Transition phasing');
    s.addChart('bar', [{ name: 'FTE in the centre', labels: yl.slice(0, 8), values: res.s('fgT').slice(0, 8) }], { x: 0.5, y: 1.5, w: 5.8, h: 3.4, barDir: 'col', chartColors: [BLUE], showLegend: false, ...chartBase, valAxisLabelFormatCode: '#,##0' });
    const sum5 = (k: string): number => res.s(k).slice(0, 6).reduce((a, b) => a + b, 0);
    const ot = LINE_GROUPS.find((g) => g.title.startsWith('One-time'))!.items.map(([k, l]) => [l, sum5(k)] as [string, number]).filter((x) => Math.abs(x[1]) > 1).sort((a, b) => b[1] - a[1]);
    tbl(s, ['One-time cost', 'Y0 to Y5'], ot.map(([l, v]) => [l, usdM(v)]), 6.6, 1.5, 6.2, [4.6, 1.6], 10);
    bullets(s, [
      `First hires start about ${model.delay} months in. Until then the work stays onshore and still costs money.`,
      'Dual running is the largest one-time cost and the easiest to let slip.',
      `${model.name}: ${MODEL_INFO[inp.model - 1].watch}`,
    ], 0.6, 5.0, 5.8, 1.7, 11);
  }

  // 11 operating model comparison
  {
    const s = frame('The choice of model moves value less than where and what you move', 'Operating model comparison');
    s.addChart('bar', [{ name: 'India', labels: inp.models.map((m) => m.name.split(' (')[0]), values: inp.models.map((_, i) => cmp.find((c) => c.dest === 1 && c.model === i + 1)!.npv5) }, { name: 'UAE', labels: inp.models.map((m) => m.name.split(' (')[0]), values: inp.models.map((_, i) => cmp.find((c) => c.dest === 2 && c.model === i + 1)!.npv5) }], { x: 0.5, y: 1.5, w: 6.4, h: 5, barDir: 'col', chartColors: [NAVY, GOLD], showLegend: true, legendPos: 'b', valAxisLabelFormatCode: fmtAx, ...chartBase, catAxisLabelFontSize: 8 });
    const sel = cmp.filter((c) => c.dest === inp.dest).sort((a, b) => b.score - a.score);
    tbl(s, ['Model', 'NPV Y0-Y5', 'Payback', 'Score'], sel.map((c) => [c.name.split(' (')[0], usdM(c.npv5), payTxt(c.payback), c.score.toFixed(2)]), 7.1, 1.5, 5.7, [2.5, 1.1, 1.3, 0.8], 9.5);
    note(s, `Table shows ${dest.name}. Score weights: cost ${pc0(inp.weights.cost)}, speed ${pc0(inp.weights.speed)}, control ${pc0(inp.weights.control)}, low risk ${pc0(inp.weights.risk)} (before normalising).`);
  }

  // 12 India vs UAE
  {
    const s = frame('India and UAE side by side', 'Destination comparison');
    const a = run({ ...inp, dest: 1 }), b = run({ ...inp, dest: 2 });
    const share = (r: typeof a, k: string): string => { const t = r.anatomy5.reduce((x, y) => x + (y.k === 'bTax' ? 0 : y.v), 0) || 1; return pc0((r.anatomy5.find((x) => x.k === k)?.v ?? 0) / t); };
    const cityOf = (r: typeof a): typeof city => r.inputs.cities[(r.inputs.dest - 1) * 7 + r.inputs.picks[r.inputs.dest - 1].c1 - 1];
    const row = (l: string, f: (r: typeof a) => string): Row => [l, f(a), f(b)];
    tbl(s, ['Measure', 'India', 'UAE'], [
      row('Primary city', (r) => cityOf(r).name.split(' (')[0]),
      row('Five-year cost of the centre', (r) => usdM(Number(r.sc.total5))),
      row('Net saving, Y0 to Y5', (r) => usdM(Number(r.sc.net5))),
      row('NPV, Y0 to Y5', (r) => usdM(Number(r.sc.npv5))),
      row('Payback', (r) => payTxt(Number(r.sc.payback))),
      row('Y5 cost per FTE', (r) => usdM(Number(r.sc.y5cpf))),
      row('Y5 run-rate saving', (r) => pc0(Number(r.sc.y5pct))),
      row('People share of cost', (r) => share(r, 'bPeople')),
      row('Facilities share of cost', (r) => share(r, 'bFac')),
      row('Tax on centre profit', (r) => (cityOf(r).tax * 100).toFixed(1) + '%'),
      row('Wage inflation / attrition', (r) => `${pc0(r.inputs.dests[r.inputs.dest - 1].wageInfl)} / ${pc0(r.inputs.dests[r.inputs.dest - 1].attr)}`),
    ], 0.6, 1.5, 7.4, [3.4, 2, 2], 11);
    bullets(s, [
      'India: deepest talent pool, lowest cost per FTE, higher attrition. Best for volume and engineering.',
      'UAE: lower tax in free zones, easy setup, smaller local pool and higher pay. Best for regional hubs and senior roles.',
      'Same model, headcount and scenario in both runs.',
    ], 8.3, 1.5, 4.5, 4, 12);
  }

  // 13 levers
  {
    const s = frame('Five-year optimisation: where the savings come from', 'Cost optimisation');
    const off = (() => { const c = structuredClone(inp); c.g.levOn = 0; return run(c); })();
    const bars = leverBars(res);
    s.addChart('bar', [{ name: 'Saving in Y5', labels: bars.map((b) => b.label), values: bars.map((b) => b.v) }], { x: 0.5, y: 1.5, w: 6.2, h: 4.2, barDir: 'col', chartColors: [NAVY], showLegend: false, valAxisLabelFormatCode: fmtAx, ...chartBase, catAxisLabelFontSize: 9 });
    s.addChart('line', [{ name: 'No levers', labels: yl.slice(1), values: off.s('cpfAll').slice(1) }, { name: 'With levers', labels: yl.slice(1), values: res.s('cpfAll').slice(1) }], { x: 6.9, y: 1.5, w: 5.9, h: 4.2, chartColors: ['94A3B8', NAVY], lineSize: 3, lineDataSymbolSize: 6, showLegend: true, legendPos: 'b', valAxisLabelFormatCode: '#,##0,"K"', ...chartBase });
    const gain = Number(sc.npv5) - Number(off.sc.npv5);
    s.addText(`Levers add ${usdM(gain)} of NPV over Y0 to Y5. Run cost per FTE is shown on the right.`, { x: 0.6, y: 5.9, w: 12, h: 0.5, fontFace: FONT, fontSize: 13, bold: true, color: NAVY });
    note(s, 'Automation, pyramid and span, lower-cost location, seat optimisation and vendor consolidation. Shares by year are editable in the model.');
  }

  // 14 business case
  {
    const s = frame(`Payback in ${payTxt(Number(sc.payback))}, with ${usdM(Number(sc.peakInv))} of peak investment`, 'Business case');
    s.addChart('bar', [{ name: 'Cost of the centre', labels: yl, values: res.s('gcc') }, { name: 'Onshore baseline', labels: yl, values: res.s('base') }], { x: 0.5, y: 1.5, w: 6.3, h: 5, barDir: 'col', chartColors: [NAVY, 'CBD5E1'], showLegend: true, legendPos: 'b', valAxisLabelFormatCode: fmtAx, ...chartBase });
    s.addChart('line', [{ name: 'Cumulative net saving', labels: yl, values: res.s('cum') }], { x: 6.9, y: 1.5, w: 5.9, h: 5, chartColors: [GOLD], lineSize: 3, lineDataSymbolSize: 6, showLegend: false, valAxisLabelFormatCode: fmtAx, ...chartBase });
  }

  // 15 scenarios
  {
    const s = frame('Bear, base and bull', 'Scenarios');
    const st = scenarioTable(inp);
    tbl(s, ['Scenario', 'Net saving Y0-Y5', 'NPV Y0-Y5', 'Payback', 'Peak investment', 'Y5 saving'], st.map((x) => [x.name, usdM(x.m.net5), usdM(x.m.npv5), payTxt(x.m.payback), usdM(x.m.peakInv), pc0(x.m.y5pct)]), 0.6, 1.6, 12.1, [2.2, 2.1, 2, 1.9, 2, 1.9], 13);
    const g1 = wageVsScale(inp);
    s.addText(`NPV Y0 to Y5: ${g1.yLabel} by ${g1.xLabel}`, { x: 0.6, y: 3.6, w: 12, h: 0.3, fontFace: FONT, fontSize: 12, bold: true, color: NAVY });
    tbl(s, ['', ...g1.xs], g1.ys.map((y, i) => [y, ...g1.v[i].map((v) => usdM(v))]), 0.6, 3.95, 12.1, undefined, 10.5);
  }

  // 16 tornado
  {
    const s = frame('What moves the answer most', 'Sensitivity');
    const t = tornado(inp).slice(0, 10).reverse();
    s.addChart('bar', [{ name: 'Driver down', labels: t.map((x) => x.label), values: t.map((x) => x.low) }, { name: 'Driver up', labels: t.map((x) => x.label), values: t.map((x) => x.high) }], { x: 0.5, y: 1.5, w: 8, h: 5.1, barDir: 'bar', chartColors: [BLUE, GOLD], showLegend: true, legendPos: 'b', catAxisLabelPos: 'low', valAxisLabelFormatCode: fmtAx, ...chartBase });
    const g2 = attrVsDelay(inp);
    s.addText(`${g2.yLabel} by ${g2.xLabel}, NPV Y0 to Y5`, { x: 8.7, y: 1.5, w: 4.2, h: 0.3, fontFace: FONT, fontSize: 11, bold: true, color: NAVY });
    tbl(s, ['', ...g2.xs], g2.ys.map((y, i) => [y, ...g2.v[i].map((v) => usdM(v))]), 8.7, 1.85, 4.1, undefined, 8.5);
    note(s, 'Change in five-year NPV when each driver moves down or up. Ranges are set in the model.');
  }

  // 17 tax and regulatory
  {
    const s = frame('Tax, transfer pricing and local rules to check', 'Regulatory notes');
    [['IN', 0.6], ['AE', 6.8]].forEach(([k, x]) => {
      s.addText(COUNTRY_NOTES[k as string].title, { x: x as number, y: 1.5, w: 5.9, h: 0.35, fontFace: FONT, fontSize: 15, bold: true, color: NAVY });
      bullets(s, COUNTRY_NOTES[k as string].points, x as number, 1.9, 5.9, 4.7, 12.5);
    });
    note(s, 'Indicative. The model applies one tax rate to the centre profit. Confirm structure, margin and incentives with local tax advisers.');
  }

  // 18 risks
  {
    const s = frame('Main risks and how the model treats them', 'Risks');
    tbl(s, ['Risk', 'Why it matters', 'In the model'], [
      ['Attrition and wage inflation', 'Replacement and lost output erase savings', 'Attrition cost line, wage index, sensitivity grids'],
      ['Slow first hires', 'Work stays onshore and still costs', 'Delay cost line and delay sensitivity'],
      ['Overrun on set-up', 'One-time costs tend to be underestimated', 'Contingency and scenario overrun'],
      ['Transfer pricing and tax', 'Margin outside the arm\'s length range', 'Markup and group tax effect, Pillar Two switch'],
      ['Knowledge loss', 'Service quality falls during transfer', 'Knowledge transfer and dual running months (cost only)'],
      ['Vendor lock-in', 'Hard to leave managed or virtual models', 'Control and risk scores, not priced'],
      ['Geopolitical and regulatory change', 'Rules, visas and tax can change', 'Not modelled. See limits'],
    ], 0.6, 1.6, 12.1, [3, 4.3, 4.8], 14, 0.6);
  }

  // 19 governance
  {
    const s = frame('How finance should track the centre after launch', 'FP&A governance');
    tbl(s, ['Measure', 'Why it matters'], KPI_GOVERNANCE.map((k) => [k.k, k.why]), 0.6, 1.6, 12.1, [4, 8.1], 14, 0.6);
    note(s, 'Review quarterly against the plan in the Excel model. Reforecast when wages, attrition or hiring pace move.');
  }

  // 20 limits
  {
    const s = frame('What this model does not do', 'Limitations');
    const half = Math.ceil(LIMITS.length / 2);
    bullets(s, LIMITS.slice(0, half), 0.6, 1.5, 6, 5.2, 11.5);
    bullets(s, LIMITS.slice(half), 6.8, 1.5, 6, 5.2, 11.5);
  }

  // compliance screen
  {
    const s = frame('Compliance screen: which operating models fit this scope', 'Compliance');
    const chk = checkAll(inp);
    const sym = { ok: 'OK', caution: 'Care', no: 'No' } as const;
    const rows = inp.funcs.map((f, i) => ({ f, i })).filter((x) => x.f.target > 0).map(({ f, i }) => [f.name, SENS_LABEL[effSens(inp, i)], ...chk.map((c) => sym[c.items.find((x) => x.id === f.id)?.fit ?? 'ok'])]);
    rows.push(['Overall', '', ...chk.map((c) => STATUS_LABEL[c.status])]);
    tbl(s, ['Function', 'Sensitivity', ...inp.models.map((m) => m.name.split(' (')[0])], rows, 0.6, 1.5, 12.1, undefined, 10, 0.32);
    note(s, `OK suitable, Care use with safeguards, No not advised. ${inp.g.regulated ? 'Regulated industry: every function raised one level. ' : ''}Rule of thumb, not a legal opinion. No cost is changed by this screen.`);
  }

  // labour law and regulation
  {
    const s = frame('Labour law and regulation: not taken into account in this model', 'Scope limits');
    s.addText(STATUTORY_INTRO, { x: 0.6, y: 1.4, w: 12.1, h: 0.7, fontFace: FONT, fontSize: 11, italic: true, color: SLATE, valign: 'top' });
    STATUTORY.forEach((b, k) => {
      const x = 0.6 + (k % 2) * 6.1, y = 2.2 + Math.floor(k / 2) * 2.3;
      s.addText(b.title, { x, y, w: 5.9, h: 0.3, fontFace: FONT, fontSize: 13, bold: true, color: NAVY });
      bullets(s, b.notModelled.slice(0, 3).map((t) => t.length > 150 ? t.slice(0, t.lastIndexOf(' ', 147)) + '...' : t), x, y + 0.3, 5.9, 1.9, 9.5);
    });
    note(s, 'Full list in the Excel file (Notes and sources) and under Method in the app.');
  }

  // 21 recommendation
  {
    const s = frame('Recommendation and next steps', 'Next steps');
    s.addShape('rect', { x: 0.6, y: 1.5, w: 12.1, h: 1.3, fill: { color: PALE }, line: { color: LIGHT } });
    s.addText(ins.recommendation, { x: 0.8, y: 1.55, w: 11.7, h: 1.2, fontFace: FONT, fontSize: 14, color: NAVY, valign: 'middle' });
    bullets(s, [
      'Replace default salary, rent and fee inputs with your own quotes and payroll data.',
      'Confirm the legal structure, transfer pricing margin and incentives with tax advisers.',
      'Test the two next-best locations and the two next-best models in the Excel file.',
      'Agree the dual running period, retention plan and transfer price before signing anything.',
      'Set owners and dates for each optimisation lever, then track the governance measures quarterly.',
    ], 0.6, 3.1, 12.1, 3.4, 14);
  }

  // 22 appendix
  {
    const s = frame('Appendix: key assumptions and sources', 'Appendix');
    const d = dest;
    tbl(s, ['Assumption', 'Value'], [
      ['Wage inflation', pc0(d.wageInfl)], ['Attrition', pc0(d.attr)], ['Bonus / benefits', `${pc0(d.bonus)} / ${pc0(d.benefits)}`],
      ['Tax on centre profit', (city.tax * 100).toFixed(1) + '%'], ['Discount rate', pc0(inp.g.discount)], ['Scenario', scen.name],
    ], 0.6, 1.5, 5.6, [3.4, 2.2], 11);
    bullets(s, [
      'Defaults are indicative ranges from public GCC and shared-services commentary: build timelines (captive 12 to 24 months, BOT 6 to 18, assisted build-out 4 to 6, JV 6 to 12), talent at 60 to 70% of cost, Tier-2 cities 25 to 50% cheaper.',
      'India: corporate tax 25.17%; transfer pricing safe harbour revised from 1 April 2026.',
      'UAE: 9% corporate tax above AED 375,000; 0% for Qualifying Free Zone Persons on qualifying income; visa, licence and gratuity costs from published schedules.',
      'Replace all defaults with client data before a decision.',
    ], 6.5, 1.5, 6.2, 5, 11);
  }
  return pptx;
}

export async function downloadDeck(inp: Inputs): Promise<void> {
  const p = await buildDeck(inp);
  const blob = (await p.write({ outputType: 'blob' })) as Blob;
  saveBlob(blob, safeName(`GCC FPA Studio ${inp.name}`) + '.pptx');
}
