import { checkAll } from '../model/compliance';
import { compareAll, compareCities, run, scenarioTable } from '../model/engine';
import { RATES } from '../model/rates';
import type { Inputs } from '../model/types';
import { BENCH, CITY_FACTS, ENTITY_STEPS } from './data';

export type Level = 'pass' | 'watch' | 'fail';
export interface Answers {
  mandate: 'cost' | 'capability' | 'innovation';
  ip: 1 | 2 | 3; // how much valuable IP the centre will create: 1 low, 3 high
  esop: boolean; // must employees receive parent equity or local ESOPs
  testMarket: boolean; // want to test India before committing to a permanent entity
  goLiveMonths: number; // months available until the first hires must start
  leadershipInHouse: boolean; // a site head can be appointed from inside the company
  wTalent: number; wCost: number; wAttr: number; wRent: number; wInc: number; wFit: number;
}
export const defaultAnswers = (): Answers => ({
  mandate: 'capability', ip: 2, esop: false, testMarket: false, goLiveMonths: 9, leadershipInHouse: false,
  wTalent: 25, wCost: 25, wAttr: 15, wRent: 10, wInc: 10, wFit: 15,
});

export interface Test { id: string; area: string; question: string; level: Level; answer: string; why: string; src: string[] }
export interface EntityOpt { id: string; name: string; score: number; pros: string[]; cons: string[]; timeline: string }
export interface CityScore { name: string; total: number; parts: Record<string, number>; npv5: number; cpf: number; rentUsdSqftYr: number; units?: number; talentShare?: number; why: string; incentive: string; note: string; src: string[] }
export interface HirePlanRow { year: number; open: number; close: number; net: number; replace: number; hires: number; perMonth: number; ratio: number; level: Level }
export interface Phase { name: string; start: number; end: number; detail: string; src?: string[] }

export interface Assessment {
  inp: Inputs;
  verdict: 'go' | 'conditions' | 'notyet';
  headline: string;
  summary: string[];
  tests: Test[];
  strategy: { fteY3: number; fteSteady: number; band: 'small' | 'mid' | 'large'; npv5: number; payback: number; bearNpv: number; bullNpv: number; y5pct: number; net5: number; peak: number; comment: string[] };
  entity: { options: EntityOpt[]; pick: EntityOpt; steps: typeof ENTITY_STEPS; tp: TpResult; reasons: string[] };
  location: { rows: CityScore[]; pick: CityScore; criteria: string[]; note: string };
  talent: { plan: HirePlanRow[]; attr: number; pace: number; replacementShare: number; pool: { city: string; poolSize: number; sharePct: number } | null; scarce: { fn: string; fte5: number; premiumLo: number; premiumHi: number }[]; leaders: { role: string; when: string; count: number; why: string }[]; leadershipBudget: number; level: Level; comment: string[] };
  op: { rows: { name: string; score: number; npv5: number; status: string; blocked: boolean }[]; pick: string; guidance: string[] };
  roadmap: Phase[];
  risks: { risk: string; why: string; action: string; src: string[] }[];
  next: string[];
}

export interface TpResult { applicable: boolean; costUsd: number; costCrore: number; billingCrore: number; headroomCrore: number; eligible: boolean; modelMarkup: number; shMargin: number; taxableDeltaUsd: number; comment: string }

const sum = (a: number[]): number => a.reduce((x, y) => x + y, 0);
const clamp = (x: number, lo = 0, hi = 100): number => Math.max(lo, Math.min(hi, x));
const norm = (v: number, lo: number, hi: number, invert = false): number => { const t = hi > lo ? (v - lo) / (hi - lo) : 0.5; return 100 * (invert ? 1 - t : t); };

export function assess(inp: Inputs, a: Answers): Assessment {
  const r = run(inp);
  const cmp = compareAll(inp);
  const scen = scenarioTable(inp);
  const dest = inp.dest;
  const model = inp.models[inp.model - 1];
  const cityIdx = (dest - 1) * 7 + inp.picks[dest - 1].c1 - 1;
  const city = inp.cities[cityIdx];
  const dl = inp.dests[dest - 1];
  const num = (k: string): number => { const v = r.sc[k]; return typeof v === 'number' && Number.isFinite(v) ? v : 0; };

  // ---- scale
  const funcs = inp.funcs.filter((f) => f.target > 0);
  const fteAt = (y: number): number => y < 1 ? 0 : sum(funcs.map((f) => f.target * f.ramp[Math.min(9, y - 1)]));
  const fteY3 = fteAt(3), fteSteady = sum(funcs.map((f) => f.target));
  const band: 'small' | 'mid' | 'large' = fteSteady < 50 ? 'small' : fteSteady < 200 ? 'mid' : 'large';
  const npv5 = num('npv5'), payback = num('payback'), y5pct = num('y5pct'), net5 = num('net5'), peak = num('peakInv');
  const bear = scen[0].m.npv5, bull = scen[2].m.npv5;

  const tests: Test[] = [];
  // 1 scale
  {
    const lvl: Level = fteSteady >= BENCH.mpe.viable ? 'pass' : fteSteady >= BENCH.mpe.small ? 'watch' : 'fail';
    tests.push({ id: 'scale', area: 'Strategy and feasibility', question: 'Is the centre big enough to justify its own overhead?', level: lvl,
      answer: `${Math.round(fteSteady)} people at steady state (${Math.round(fteY3)} by year 3).`,
      why: lvl === 'pass' ? `At 100 people or more a centre carries its fixed leadership, admin and technology costs without a large penalty per head. ${fteSteady >= BENCH.mpe.strong ? 'Above about 200 it is usually cheaper than a provider.' : ''}`
        : lvl === 'watch' ? 'Between 50 and 100 people the fixed costs weigh on cost per head. A virtual GCC or hybrid model may fit better until you reach 100.'
          : 'Under 50 people the fixed costs of an own centre are hard to recover. Consider a managed service or a virtual GCC, or widen the scope.', src: BENCH.mpe.src });
  }
  // 2 economics
  {
    const lvl: Level = npv5 > 0 && payback > 0 && payback <= 5 ? 'pass' : npv5 > 0 ? 'watch' : 'fail';
    tests.push({ id: 'econ', area: 'Strategy and feasibility', question: 'Does the business case pay back?', level: lvl,
      answer: `Five-year NPV ${usd(npv5)}, payback ${payback >= 99 ? 'beyond year 10' : payback <= 0 ? 'immediate' : payback.toFixed(1) + ' years'}, net saving ${usd(net5)} over five years.`,
      why: lvl === 'pass' ? 'Positive NPV and payback inside five years, in line with the three to five years reported for own centres.' : lvl === 'watch' ? 'Positive NPV but payback is slow. The case depends on years six to ten, so test it against delays.' : 'NPV is negative over five years. The centre costs more than it saves on these inputs.', src: BENCH.breakevenYears.src });
  }
  // 3 downside
  {
    const lvl: Level = bear > 0 ? 'pass' : npv5 > 0 ? 'watch' : 'fail';
    tests.push({ id: 'bear', area: 'Strategy and feasibility', question: 'Does the case survive a bad scenario?', level: lvl,
      answer: `Bear ${usd(bear)}, Base ${usd(npv5)}, Bull ${usd(bull)} (five-year NPV).`,
      why: lvl === 'pass' ? 'Still positive when wages, attrition, rent and delays move against you.' : lvl === 'watch' ? 'Positive in the base case, negative in the bear case. The decision rests on execution going to plan.' : 'Negative in the base case already.', src: [] });
  }
  // 4 mandate
  {
    const wantsControl = a.mandate !== 'cost';
    const lvl: Level = wantsControl && model.control < 3 ? 'watch' : a.mandate === 'cost' && y5pct < 0.2 ? 'watch' : 'pass';
    tests.push({ id: 'mandate', area: 'Strategy and feasibility', question: 'Does the operating model match what the centre is for?', level: lvl,
      answer: `Mandate: ${a.mandate === 'cost' ? 'cost and efficiency' : a.mandate === 'capability' ? 'capability and speed' : 'innovation and ownership of products'}. Model: ${model.name}. Run-rate saving in year 5: ${(y5pct * 100).toFixed(0)}%.`,
      why: wantsControl && model.control < 3 ? 'A capability or innovation mandate needs control over people and IP. This model gives limited control.' : a.mandate === 'cost' && y5pct < 0.2 ? 'A cost mandate normally needs a saving of 20 percent or more at run rate. This case is below that.' : 'The model gives the control the mandate needs, and the saving is in a normal range.', src: [] });
  }
  // 5 compliance
  const chk = checkAll(inp)[inp.model - 1];
  {
    const lvl: Level = chk.status === 'excluded' ? 'fail' : chk.status === 'caution' ? 'watch' : 'pass';
    tests.push({ id: 'comp', area: 'Entity and regulatory', question: 'Would your compliance team approve this model for this work?', level: lvl,
      answer: chk.status === 'ok' ? 'Suitable for the functions in scope.' : chk.status === 'caution' ? 'Use with care for part of the scope.' : 'Not advised for part of the scope.',
      why: 'Based on the sensitivity of each function (regulated data, financial reporting, security) against how much control the operating model leaves with you.', src: [] });
  }

  // ---- transfer pricing
  const costUsd = sum(['bPeople', 'bFac', 'bTech', 'bMgmt'].map((k) => r.s(k)[5]));
  const inrRate = RATES.INR;
  const costCrore = costUsd * inrRate / 1e7;
  const billingCrore = costCrore * (1 + BENCH.tp.margin);
  const tp: TpResult = {
    applicable: dest === 1, costUsd, costCrore, billingCrore, headroomCrore: BENCH.tp.threshold - billingCrore,
    eligible: billingCrore <= BENCH.tp.threshold, modelMarkup: dl.tpMarkup, shMargin: BENCH.tp.margin,
    taxableDeltaUsd: costUsd * (dl.tpMarkup - BENCH.tp.margin),
    comment: dest === 1 ? '' : 'The Indian safe harbour does not apply to a UAE centre. Check UAE corporate tax and transfer pricing rules.',
  };
  if (dest === 1) {
    tp.comment = tp.eligible
      ? `Year 5 billing to the parent is about Rs ${Math.round(billingCrore).toLocaleString('en-IN')} crore, inside the Rs ${BENCH.tp.threshold.toLocaleString('en-IN')} crore limit. The safe harbour is available at ${(BENCH.tp.margin * 100).toFixed(1)}% on operating cost. Your model assumes ${(dl.tpMarkup * 100).toFixed(0)}%, so ${dl.tpMarkup > BENCH.tp.margin ? 'India taxable profit would be lower under the safe harbour' : 'the safe harbour margin is higher than your assumption'}.`
      : `Year 5 billing is about Rs ${Math.round(billingCrore).toLocaleString('en-IN')} crore, above the Rs ${BENCH.tp.threshold.toLocaleString('en-IN')} crore limit. Plan for an advance pricing agreement or a full transfer pricing study.`;
    tests.push({ id: 'tp', area: 'Entity and regulatory', question: 'Can you get tax certainty on what the parent pays the centre?', level: tp.eligible ? 'pass' : 'watch', answer: tp.comment, why: BENCH.tp.note, src: BENCH.tp.src });
  }

  // ---- entity
  const entity: EntityOpt[] = (() => {
    const t = BENCH.entityWeeks;
    const reg = !!inp.g.regulated;
    const wos: EntityOpt = { id: 'wos', name: 'Wholly owned subsidiary (private limited company)', score: 2, pros: ['The most common GCC structure', 'Clear ownership and protection of IP created in India', 'Needed for local employee stock plans', 'Simplest base for intercompany billing and transfer pricing', 'Highest control for regulated work'], cons: ['Full statutory compliance: board, audit, annual filings', 'Needs capital and at least one director resident in India', 'Harder to exit than a provider arrangement'], timeline: `${t.lo} to ${t.hi} weeks to incorporate, then registrations and a bank account` };
    const llp: EntityOpt = { id: 'llp', name: 'Limited liability partnership (LLP)', score: 0, pros: ['Lighter compliance and lower running cost', 'Flexible for a small or R&D-style centre'], cons: ['Not suited if you need employee stock plans', 'Weaker for IP ownership and complex intercompany billing', 'Harder to scale to a large centre'], timeline: `${t.lo} to ${t.hi} weeks` };
    const branch: EntityOpt = { id: 'branch', name: 'Branch office', score: -3, pros: ['Low commitment, extension of the foreign company'], cons: ['Needs Reserve Bank of India approval', 'Limited permitted activities', 'Generally not used to form a GCC'], timeline: 'Approval-dependent, usually longer than incorporating a company' };
    const prov: EntityOpt = { id: 'provider', name: 'Provider-hosted first (build-operate-transfer or virtual GCC), own entity later', score: 0, pros: ['Fastest start: the provider employs staff and holds the entity', 'Lets you test the market before committing capital', 'Lowest upfront cost and risk of a wrong start'], cons: ['You do not own the entity or the employment relationship at the start', 'Regulated data sits with a third party', 'Transfer or exit has to be planned from day one'], timeline: 'Weeks to start; transfer typically after 18 to 36 months' };
    if (a.ip === 3) { wos.score += 3; prov.score -= 3; llp.score -= 1; }
    if (a.ip === 1) { llp.score += 1; }
    if (a.esop) { wos.score += 3; llp.score -= 3; prov.score -= 1; }
    if (fteSteady >= 100) { wos.score += 2; llp.score -= 1; prov.score -= 1; }
    if (fteSteady >= 200) { wos.score += 1; prov.score -= 2; }
    if (fteSteady < 50) { prov.score += 3; llp.score += 1; wos.score -= 1; }
    if (a.goLiveMonths < 4) { prov.score += 3; wos.score -= 1; }
    if (a.testMarket) { prov.score += 3; wos.score -= 2; branch.score += 1; }
    if (reg) { wos.score += 1; prov.score -= 2; }
    if (a.mandate === 'cost' && fteSteady < 100) prov.score += 1;
    return [wos, llp, prov, branch].sort((x, y) => y.score - x.score);
  })();
  const ePick = entity[0];
  const eReasons: string[] = [];
  if (a.ip === 3) eReasons.push('You expect to create valuable IP, which favours owning the entity.');
  if (a.esop) eReasons.push('You need employee stock plans, which only a company can offer.');
  if (fteSteady >= 100) eReasons.push(`At ${Math.round(fteSteady)} people the scale supports a full subsidiary.`);
  if (fteSteady < 50) eReasons.push(`At ${Math.round(fteSteady)} people a provider arrangement avoids fixed overhead.`);
  if (a.goLiveMonths < 4) eReasons.push('Your start date is under four months, which a provider-hosted start meets more easily.');
  if (a.testMarket) eReasons.push('You want to test before committing.');
  if (inp.g.regulated) eReasons.push('The work is regulated, so direct control matters.');
  if (!eReasons.length) eReasons.push('No answer pushes strongly either way, so the market default (a wholly owned subsidiary) leads.');

  // ---- location
  const rows = compareCities(inp, dest);
  const facts = dest === 1 ? CITY_FACTS : [];
  const engFn = sum(funcs.filter((f) => ['app', 'eng'].includes(f.id)).map((f) => f.target));
  const dataFn = sum(funcs.filter((f) => f.id === 'dat').map((f) => f.target));
  const totalFn = fteSteady || 1;
  const wsum = a.wTalent + a.wCost + a.wAttr + a.wRent + a.wInc + a.wFit || 1;
  const cpfs = rows.map((x) => x.cpf), rents = rows.map((x) => x.rent);
  const baseAttr = inp.cities.slice((dest - 1) * 7, dest * 7).map((c) => c.attrAdj);
  const scored: CityScore[] = rows.map((cr, i) => {
    const f = facts.find((x) => x.name === cr.name);
    // Smaller cities have smaller specialist pools: judgement, from S17 and S30. Full marks up to 150 people, tapering after.
    const talent = cr.talent * 10 * (cr.tier === 2 ? clamp(150 / Math.max(1, fteSteady), 0.3, 1) : 1);
    const cost = norm(cr.cpf, Math.min(...cpfs), Math.max(...cpfs), true);
    const attr = norm(baseAttr[i], Math.min(...baseAttr), Math.max(...baseAttr), true);
    const rent = norm(cr.rent, Math.min(...rents), Math.max(...rents), true);
    const inc = f ? (f.incentive / 3) * 100 : 40;
    const fit = f ? (f.fit.eng * engFn + f.fit.data * dataFn + f.fit.neutral * (totalFn - engFn - dataFn)) / totalFn : 60;
    const gate = cr.tier === 2 ? clamp(150 / Math.max(1, fteSteady), 0.5, 1) : 1;
    const total = gate * (a.wTalent * talent + a.wCost * cost + a.wAttr * attr + a.wRent * rent + a.wInc * inc + a.wFit * fit) / wsum;
    const best = Object.entries({ talent, cost, attrition: attr, rent, incentives: inc, 'function fit': fit }).sort((x, y) => y[1] - x[1]).slice(0, 2).map((x) => x[0]);
    return { name: cr.name, total, parts: { Talent: talent, Cost: cost, Attrition: attr, Rent: rent, Incentives: inc, 'Function fit': fit }, npv5: cr.npv5, cpf: cr.cpf, rentUsdSqftYr: cr.rent,
      units: f?.units, talentShare: f?.talentShare, why: `Strongest on ${best.join(' and ')}.`, incentive: f?.incentiveNote ?? 'No incentive data is held for this location.', note: f?.note ?? '', src: f?.src ?? [] };
  }).sort((x, y) => y.total - x.total);

  // ---- talent
  const attr = clamp(dl.attr + city.attrAdj + inp.scenarios[inp.scenario - 1].attrAdj, 0, 0.5);
  const ach = inp.scenarios[inp.scenario - 1].hireAch;
  const botLike = model.markup > 0 && model.ownedFrom > 1;
  const paceRef = botLike ? 100 / ((BENCH.hiring.botTo100Months[0] + BENCH.hiring.botTo100Months[1]) / 2) : 100 / ((BENCH.hiring.captiveTo100Months[0] + BENCH.hiring.captiveTo100Months[1]) / 2);
  const plan: HirePlanRow[] = [1, 2, 3, 4, 5].map((y) => {
    const open = fteAt(y - 1) * (y === 1 ? 0 : ach), close = fteAt(y) * ach;
    const net = Math.max(0, close - open), replace = attr * (open + close) / 2, hires = net + replace, perMonth = hires / 12, ratio = perMonth / paceRef;
    return { year: y, open, close, net, replace, hires, perMonth, ratio, level: ratio <= 2 ? 'pass' : ratio <= 3.5 ? 'watch' : 'fail' };
  });
  const totalHires = sum(plan.map((p) => p.hires)), totalRepl = sum(plan.map((p) => p.replace));
  const worst = plan.reduce((m, p) => (p.ratio > m.ratio ? p : m), plan[0]);
  const tLevel: Level = plan.some((p) => p.level === 'fail') ? 'fail' : plan.some((p) => p.level === 'watch') ? 'watch' : 'pass';
  const cf = dest === 1 ? CITY_FACTS.find((x) => x.name === city.name) : undefined;
  const pool = cf?.talentShare ? { city: city.name, poolSize: cf.talentShare * BENCH.pool.india, sharePct: fteSteady / (cf.talentShare * BENCH.pool.india) } : null;
  const scarce = funcs.filter((f) => ['dat', 'eng'].includes(f.id)).map((f) => ({ fn: f.name, fte5: f.target, premiumLo: f.target * (dest === 1 ? f.salIN : f.salAE) * BENCH.talent.aiPremium[0] * (f.id === 'dat' ? 1 : 0.5), premiumHi: f.target * (dest === 1 ? f.salIN : f.salAE) * BENCH.talent.aiPremium[1] * (f.id === 'dat' ? 1 : 0.5) }));
  const heads = funcs.filter((f) => f.target >= 20).length;
  const leaders = [
    { role: 'Site or GCC head', when: a.leadershipInHouse ? 'Appoint at charter approval; no search needed' : 'Start the search at charter approval, about 4 to 6 months before the first hires', count: 1, why: 'Signs the lease, hires the team and owns the relationship with the parent. Everything waits for this role.' },
    { role: 'Finance and compliance lead', when: 'Within the first 3 months', count: 1, why: 'Entity filings, payroll, tax and transfer pricing documentation run through this role.' },
    { role: 'HR and talent acquisition head', when: 'Before the first function hires', count: 1, why: 'Sets pay bands and the hiring engine; the pace tests above depend on it.' },
    { role: 'Function heads', when: 'One per function with 20 or more people, ahead of that function\'s ramp', count: heads, why: 'Build the team, take over knowledge transition and hold quality.' },
    { role: 'Technical leads (staff engineers, platform leads)', when: 'Early in year 1, before the team passes about 100', count: fteSteady >= 100 ? Math.max(2, Math.round(fteSteady / 60)) : 1, why: BENCH.leadership.note },
    { role: 'Facilities and administration lead', when: 'Before fit-out starts', count: 1, why: 'Real estate, security, transport and vendor contracts.' },
  ];
  const tComment = [
    `Across five years the plan needs about ${Math.round(totalHires).toLocaleString('en-IN')} hires, of which about ${Math.round(totalRepl).toLocaleString('en-IN')} (${(totalRepl / totalHires * 100).toFixed(0)}%) replace people who leave at ${(attr * 100).toFixed(0)}% attrition. Reported planned hiring across GCCs is about ${(BENCH.talent.replacementShare * 100).toFixed(0)}% replacement.`,
    `The busiest year is year ${worst.year}: about ${Math.round(worst.perMonth)} hires a month, ${worst.ratio.toFixed(1)} times the pace a new centre has shown (about ${Math.round(paceRef)} a month).`,
    pool ? `Your year 5 headcount is ${(pool.sharePct * 100).toFixed(2)}% of the roughly ${Math.round(pool.poolSize / 1000).toLocaleString('en-IN')} thousand GCC professionals already working in ${pool.city}. Pool depth is not the constraint; hiring speed and scarce skills are.` : 'City pool data is held for Indian cities only.',
    `${(BENCH.talent.over45days * 100).toFixed(0)}% of GCCs take more than 45 days to fill critical roles. Plan 60 days or more for scarce skills.`,
  ];
  tests.push({ id: 'talent', area: 'Talent and workforce', question: 'Can you hire the people at the pace the plan needs?', level: tLevel,
    answer: `Peak hiring pace ${Math.round(worst.perMonth)} a month in year ${worst.year} (${worst.ratio.toFixed(1)} times the pace new centres have shown).`,
    why: tLevel === 'pass' ? 'Within what new centres have managed.' : tLevel === 'watch' ? 'Above the demonstrated pace. Use a hiring partner, a phased ramp or a bigger first-year talent team.' : 'Far above the demonstrated pace. Slow the ramp or move part of the work to a provider.', src: BENCH.hiring.src });
  {
    const typical = band === 'small' ? BENCH.setupMonths.small : band === 'mid' ? BENCH.setupMonths.mid : BENCH.setupMonths.large;
    const need = Math.max(typical[0], model.delay + 2);
    const lvl: Level = a.goLiveMonths >= typical[1] ? 'pass' : a.goLiveMonths >= need ? 'watch' : 'fail';
    tests.push({ id: 'time', area: 'Operating model and transition', question: 'Is the start date realistic?', level: lvl,
      answer: `You allow ${a.goLiveMonths} months. Typical for ${band === 'small' ? 'under 50' : band === 'mid' ? '50 to 200' : 'over 200'} people is ${typical[0]} to ${typical[1]} months; this model starts hiring at month ${model.delay}.`,
      why: lvl === 'pass' ? 'Enough time for entity, space, leadership and first hires.' : lvl === 'watch' ? 'Tight. Start leadership, entity and lease work in parallel.' : 'Too short for an own centre. A provider-hosted start is the only route to this date.', src: BENCH.setupMonths.src });
  }

  // ---- operating model
  const inDest = cmp.filter((x) => x.dest === dest);
  const opRows = inDest.map((x) => ({ name: x.name, score: x.score, npv5: x.npv5, status: x.status === 'ok' ? 'Suitable' : x.status === 'caution' ? 'Use with care' : 'Not advised', blocked: x.blocked })).sort((p, q) => q.score - p.score);
  const opPick = (opRows.find((x) => !x.blocked && x.status !== 'Not advised') ?? opRows[0]).name;
  const guidance: string[] = [];
  if (fteSteady < 100) guidance.push('Under 100 people: a virtual GCC or hybrid usually beats a full own centre until you grow.');
  if (a.goLiveMonths < 6) guidance.push('Start under six months: build-operate-transfer or a virtual GCC. Captive centres take 16 to 24 weeks just to the first hire.');
  if (a.ip === 3 || inp.g.regulated) guidance.push('High IP or regulated work: keep the core captive. Use providers only for routine, low-sensitivity tasks.');
  guidance.push(BENCH.assisted.note);
  guidance.push(BENCH.standalone.note);

  // ---- roadmap
  const d = model.delay + inp.scenarios[inp.scenario - 1].delayAdj;
  const full = band === 'small' ? BENCH.setupMonths.small[1] : band === 'mid' ? BENCH.setupMonths.mid[1] : BENCH.setupMonths.large[1];
  const ov = model.overlap;
  const roadmap: Phase[] = [
    { name: 'Charter, business case and approval', start: 0, end: 2, detail: 'Mandate, scope, success measures, entity direction and budget approved by the board.', src: ['S4'] },
    { name: 'Entity and regulatory set-up', start: 1, end: Math.max(3, 1 + 2), detail: `Incorporation takes about ${BENCH.entityWeeks.lo} to ${BENCH.entityWeeks.hi} weeks; registrations, bank account and transfer pricing choice follow.`, src: ['S11', 'S12'] },
    { name: 'Leadership hiring', start: 1, end: Math.max(3, d), detail: 'Site head first, then finance, HR and function heads.', src: ['S27', 'S25'] },
    { name: 'Location and workspace', start: 2, end: Math.max(4, d + 1), detail: 'Lease, or serviced seats from day one; fit-out and IT set-up.', src: ['S28'] },
    { name: 'First hires and team ramp', start: d, end: d + 12, detail: `Year 1 ramp per function; about ${Math.round(plan[0].hires)} hires in year 1.` },
    { name: 'Knowledge transition and parallel run', start: d + 1, end: d + 1 + ov + 3, detail: `About ${ov} months of dual running per transferred role in this model, plus handover.` },
    { name: 'Stabilise and transform', start: Math.max(full, d + 6), end: Math.max(full, d + 6) + 12, detail: 'Move from lift-and-shift to improving the work: automation, quality, ownership.', src: ['S5'] },
  ];
  if (model.transferYear > 0) roadmap.push({ name: 'Transfer to the parent', start: model.transferYear * 12 - 3, end: model.transferYear * 12, detail: `Provider hands the entity, people and tools to the parent. Typically after ${BENCH.bot.transferMonths[0]} to ${BENCH.bot.transferMonths[1]} months.`, src: BENCH.bot.src });

  // ---- risks
  const risks: Assessment['risks'] = [
    { risk: 'Attrition and replacement hiring', why: `${(attr * 100).toFixed(0)}% a year in this model means about ${Math.round(totalRepl)} replacement hires over five years.`, action: 'Budget replacement cost, build retention and internal mobility from the start.', src: BENCH.talent.src },
    { risk: 'Scarce AI, data and platform skills', why: `Shortfall of ${BENCH.talent.aiShortfall.map((x) => x * 100).join(' to ')}% in these skills; AI and ML roles carry a further ${BENCH.talent.aiPremium.map((x) => x * 100).join(' to ')}% pay premium.`, action: 'Hire these roles first, in the deepest city, or pay the premium. Do not assume average pay.', src: ['S26', 'S5'] },
    { risk: 'Leadership gap', why: BENCH.leadership.note, action: 'Start the site head search early. Consider seeding with an experienced leader from the parent.', src: BENCH.leadership.src },
    { risk: 'Labour Codes cost and compliance', why: BENCH.labour.note, action: 'Re-cut salary structures and model PF and gratuity by pay band before offers go out.', src: BENCH.labour.src },
    { risk: 'Transfer pricing and permanent establishment', why: 'Tax authorities test whether the centre is paid fairly and whether parent staff direct it.', action: dest === 1 ? 'Decide safe harbour, APA or full study in year 1. Keep governance in line with the contracts.' : 'Take local advice on UAE corporate tax and transfer pricing.', src: ['S7'] },
    { risk: 'AI changes the headcount you need', why: BENCH.ai.note, action: 'Use the automation lever in the model, and plan roles that grow with AI rather than shrink.', src: BENCH.ai.src },
    { risk: 'Savings eroded by standalone overhead', why: BENCH.standalone.note, action: 'Compare with a hybrid and measure value beyond cost.', src: BENCH.standalone.src },
  ];
  tests.forEach((t) => { if (t.level === 'fail') risks.unshift({ risk: t.question, why: t.answer, action: t.why, src: t.src }); });

  // ---- verdict
  const fails = tests.filter((t) => t.level === 'fail'), watches = tests.filter((t) => t.level === 'watch');
  const verdict: Assessment['verdict'] = fails.length ? 'notyet' : watches.length >= 3 || tests.find((t) => t.id === 'econ')?.level === 'watch' ? 'conditions' : 'go';
  const cityPick = scored[0];
  const headline = verdict === 'go' ? 'Go: the case holds up on the tests we can run'
    : verdict === 'conditions' ? 'Go, with conditions: fix the amber items before committing'
      : 'Not as designed: change the design before committing';
  const summary = [
    `${Math.round(fteSteady)} people, ${model.name.toLowerCase()}, ${city.name}: five-year NPV ${usd(npv5)}, payback ${payback >= 99 ? 'beyond year 10' : payback.toFixed(1) + ' years'}.`,
    `Entity: ${ePick.name.toLowerCase()}.`,
    `Highest-scoring ${dest === 1 ? 'city' : 'zone'} on your weights: ${cityPick.name}${cityPick.name !== city.name ? ` (you modelled ${city.name})` : ''}.`,
    fails.length ? `Failing: ${fails.map((t) => t.question.toLowerCase()).join('; ')}` : watches.length ? `To fix: ${watches.map((t) => t.question.toLowerCase()).join('; ')}` : 'No failing or amber tests.',
  ];
  const strategyComment = [
    `Scope: ${funcs.map((f) => `${f.name} ${f.target}`).join(', ')}.`,
    `Run-rate saving in year 5 is ${(y5pct * 100).toFixed(0)}% against doing the work onshore; peak cumulative investment is ${usd(peak)}.`,
    BENCH.breakevenYears.note,
  ];
  const next = [
    'Confirm scope and the sensitivity of each function with risk and compliance.',
    `Shortlist ${scored.slice(0, 3).map((x) => x.name).join(', ')} and visit before choosing.`,
    'Take counsel on the entity, FEMA reporting, transfer pricing and the Labour Codes.',
    'Start the site head search now; it is the first critical-path item.',
    'Replace the indicative defaults in the Assumptions drawer with your own quotes and salary data, then re-run.',
  ];

  return { inp, verdict, headline, summary, tests, strategy: { fteY3, fteSteady, band, npv5, payback, bearNpv: bear, bullNpv: bull, y5pct, net5, peak, comment: strategyComment },
    entity: { options: entity, pick: ePick, steps: ENTITY_STEPS, tp, reasons: eReasons },
    location: { rows: scored, pick: cityPick, criteria: ['Talent', 'Cost', 'Attrition', 'Rent', 'Incentives', 'Function fit'], note: dest === 1 ? 'Cost, attrition, rent and talent come from your inputs and the model. Incentives and function fit are judgement scores built from the cited sources, not a published ranking. Smaller cities are scaled down above 150 people because their specialist pools are thinner (a judgement setting).' : 'Incentive and function-fit data is held for Indian cities only; UAE zones use the cost and talent inputs.' },
    talent: { plan, attr, pace: paceRef, replacementShare: totalRepl / totalHires, pool, scarce, leaders, leadershipBudget: dl.leadership, level: tLevel, comment: tComment },
    op: { rows: opRows, pick: opPick, guidance }, roadmap, risks, next };
}

export function usd(v: number): string {
  const a = Math.abs(v);
  const s = a >= 1e9 ? (a / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (a / 1e6).toFixed(1) + 'M' : a >= 1e3 ? (a / 1e3).toFixed(0) + 'K' : a.toFixed(0);
  return (v < 0 ? '-$' : '$') + s;
}
