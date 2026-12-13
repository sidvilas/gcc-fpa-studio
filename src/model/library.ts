import type { City, DestLib, FuncDef, Globals, Inputs, Levers, ModelDef, Origin, Scenario } from './types';

// ---------- Column specs: used by the Excel Inputs sheet and the editable tables in the app ----------
export interface ColSpec { k: string; label: string; fmt: 'int' | 'num' | 'usd' | 'pct' | 'x' | 'text'; }

export const FUNC_COLS: ColSpec[] = [
  { k: 'name', label: 'Function', fmt: 'text' },
  { k: 'transactional', label: 'Routine work (1/0)', fmt: 'int' },
  { k: 'target', label: 'Target FTE', fmt: 'int' },
  { k: 'salIN', label: 'Base salary India', fmt: 'usd' },
  { k: 'salAE', label: 'Base salary UAE', fmt: 'usd' },
  { k: 'salUS', label: 'Base salary onshore (US ref)', fmt: 'usd' },
  { k: 'shift', label: 'Shift share', fmt: 'pct' },
  { k: 'tech', label: 'Tech intensity', fmt: 'x' },
];

export const DEST_COLS: ColSpec[] = [
  { k: 'name', label: 'Destination', fmt: 'text' },
  { k: 'benefits', label: 'Benefits and statutory', fmt: 'pct' },
  { k: 'bonus', label: 'Bonus', fmt: 'pct' },
  { k: 'wageInfl', label: 'Wage inflation', fmt: 'pct' },
  { k: 'rentEsc', label: 'Rent escalation', fmt: 'pct' },
  { k: 'fxDrift', label: 'Currency depreciation vs USD', fmt: 'pct' },
  { k: 'attr', label: 'Attrition', fmt: 'pct' },
  { k: 'recruitFee', label: 'Recruiting cost (% salary)', fmt: 'pct' },
  { k: 'training', label: 'Training (% people cost)', fmt: 'pct' },
  { k: 'onboard', label: 'Onboarding and visa per hire', fmt: 'usd' },
  { k: 'sqftSeat', label: 'Sq ft per seat', fmt: 'num' },
  { k: 'cam', label: 'Common area charges (% rent)', fmt: 'pct' },
  { k: 'utilities', label: 'Power and utilities per seat', fmt: 'usd' },
  { k: 'housekeeping', label: 'Housekeeping and security per seat', fmt: 'usd' },
  { k: 'landscaping', label: 'Landscaping and grounds per seat', fmt: 'usd' },
  { k: 'cafeteria', label: 'Cafeteria and pantry per FTE', fmt: 'usd' },
  { k: 'transport', label: 'Transport per shift FTE', fmt: 'usd' },
  { k: 'cowork', label: 'Serviced seat price', fmt: 'usd' },
  { k: 'fitout', label: 'Fit-out per seat', fmt: 'usd' },
  { k: 'itSetup', label: 'IT and network setup per seat', fmt: 'usd' },
  { k: 'entity', label: 'Entity, licences, tax and legal setup', fmt: 'usd' },
  { k: 'legal', label: 'Audit and compliance per year', fmt: 'usd' },
  { k: 'leadership', label: 'Site leadership per year', fmt: 'usd' },
  { k: 'ga', label: 'Insurance and admin per year', fmt: 'usd' },
  { k: 'device', label: 'Laptop per FTE', fmt: 'usd' },
  { k: 'software', label: 'Software per FTE', fmt: 'usd' },
  { k: 'cloud', label: 'Cloud per FTE', fmt: 'usd' },
  { k: 'network', label: 'Network and security per FTE', fmt: 'usd' },
  { k: 'tpMarkup', label: 'Transfer pricing markup', fmt: 'pct' },
  { k: 'incentive', label: 'Capex incentive', fmt: 'pct' },
  { k: 'fteRatio', label: 'Centre FTE per onshore FTE', fmt: 'x' },
];

export const CITY_COLS: ColSpec[] = [
  { k: 'country', label: 'Country (1 India, 2 UAE)', fmt: 'int' },
  { k: 'name', label: 'City or zone', fmt: 'text' },
  { k: 'rent', label: 'Rent USD per sq ft per year', fmt: 'num' },
  { k: 'salIdx', label: 'Salary index', fmt: 'x' },
  { k: 'attrAdj', label: 'Attrition adjustment', fmt: 'pct' },
  { k: 'tax', label: 'Tax rate on centre profit', fmt: 'pct' },
  { k: 'talent', label: 'Talent depth (1-10)', fmt: 'int' },
  { k: 'tier', label: 'Tier', fmt: 'int' },
];

export const ORIGIN_COLS: ColSpec[] = [
  { k: 'name', label: 'Where the work sits today', fmt: 'text' },
  { k: 'mult', label: 'Salary level vs US', fmt: 'x' },
  { k: 'burden', label: 'Payroll burden', fmt: 'pct' },
  { k: 'bonus', label: 'Bonus', fmt: 'pct' },
  { k: 'infl', label: 'Wage inflation (USD)', fmt: 'pct' },
  { k: 'facilities', label: 'Facilities per FTE', fmt: 'usd' },
  { k: 'tech', label: 'Technology per FTE', fmt: 'usd' },
  { k: 'sevMonths', label: 'Severance (months)', fmt: 'num' },
  { k: 'taxRate', label: 'Corporate tax rate', fmt: 'pct' },
];

export const MODEL_COLS: ColSpec[] = [
  { k: 'name', label: 'Operating model', fmt: 'text' },
  { k: 'setupShare', label: 'Setup capex funded by parent', fmt: 'pct' },
  { k: 'markup', label: 'Provider markup on run cost', fmt: 'pct' },
  { k: 'feeYears', label: 'Years provider markup applies', fmt: 'int' },
  { k: 'transferYear', label: 'Transfer or buy-out year', fmt: 'int' },
  { k: 'transferMult', label: 'Transfer fee (x yearly markup)', fmt: 'x' },
  { k: 'transitionPct', label: 'Build or transition fee (% Y3 run cost)', fmt: 'pct' },
  { k: 'delay', label: 'Months to first hires', fmt: 'int' },
  { k: 'overlap', label: 'Dual running months', fmt: 'num' },
  { k: 'ownShare', label: 'Leadership and admin carried by parent', fmt: 'pct' },
  { k: 'ownedFrom', label: 'Parent owns entity from year', fmt: 'int' },
  { k: 'hybrid', label: 'Hybrid split (1/0)', fmt: 'int' },
  { k: 'cowork', label: 'Serviced seats (1/0)', fmt: 'int' },
  { k: 'control', label: 'Control (1-5)', fmt: 'int' },
  { k: 'speed', label: 'Speed (1-5)', fmt: 'int' },
  { k: 'risk', label: 'Low risk (1-5)', fmt: 'int' },
];

export const SCEN_COLS: ColSpec[] = [
  { k: 'name', label: 'Scenario', fmt: 'text' },
  { k: 'wageAdj', label: 'Wage inflation adj', fmt: 'pct' },
  { k: 'attrAdj', label: 'Attrition adj', fmt: 'pct' },
  { k: 'delayAdj', label: 'Delay adj (months)', fmt: 'num' },
  { k: 'hireAch', label: 'Hiring achieved', fmt: 'pct' },
  { k: 'overrun', label: 'Cost overrun', fmt: 'pct' },
  { k: 'rentAdj', label: 'Rent escalation adj', fmt: 'pct' },
  { k: 'fxAdj', label: 'Currency drift adj', fmt: 'pct' },
];

export const GLOBAL_SPECS: { k: keyof Globals; label: string; fmt: ColSpec['fmt']; note: string }[] = [
  { k: 'discount', label: 'Discount rate', fmt: 'pct', note: 'Used for NPV' },
  { k: 'scale', label: 'Headcount scale', fmt: 'x', note: 'Multiplies every function target' },
  { k: 'contingency', label: 'One-time contingency', fmt: 'pct', note: 'On setup and transition cost' },
  { k: 'pmo', label: 'Programme office', fmt: 'pct', note: 'On setup and transition cost' },
  { k: 'displaced', label: 'Roles displaced onshore', fmt: 'pct', note: 'Drives severance, dual running and knowledge transfer' },
  { k: 'retention', label: 'Retention bonus', fmt: 'pct', note: 'Share of onshore annual cost for displaced roles' },
  { k: 'kt', label: 'Knowledge transfer per role', fmt: 'usd', note: 'Travel, training, documentation' },
  { k: 'recovUplift', label: 'Provider capex recovery uplift', fmt: 'pct', note: 'Financing charge when a provider funds setup' },
  { k: 'techInfl', label: 'Technology inflation', fmt: 'pct', note: 'USD priced' },
  { k: 'rampLoss', label: 'Productivity loss per replacement', fmt: 'pct', note: 'Share of annual cost lost per leaver replaced' },
  { k: 'seatRatio', label: 'Seats per FTE', fmt: 'x', note: 'Hybrid working lowers this' },
  { k: 'levOn', label: 'Apply optimisation levers (1/0)', fmt: 'int', note: 'Switch levers on or off' },
  { k: 'pillar2', label: 'Pillar Two minimum tax applies (1/0)', fmt: 'int', note: 'Lifts the centre tax rate to at least 15%' },
];

// ---------- Defaults ----------
const mkRamp = (a: number[]): number[] => {
  const r = [...a];
  while (r.length < 10) r.push(1);
  return r.slice(0, 10);
};

export const defaultFuncs = (): FuncDef[] => [
  { id: 'cs', name: 'Customer service', transactional: 1, target: 0, ramp: mkRamp([0.3, 0.7, 1]), salIN: 6500, salAE: 15000, salUS: 42000, shift: 1.0, tech: 0.7, sens: 2 },
  { id: 'fa', name: 'Finance and accounting', transactional: 1, target: 0, ramp: mkRamp([0.25, 0.6, 0.9, 1]), salIN: 13500, salAE: 30000, salUS: 75000, shift: 0.25, tech: 0.8, sens: 3 },
  { id: 'hr', name: 'HR operations', transactional: 1, target: 0, ramp: mkRamp([0.3, 0.7, 1]), salIN: 12500, salAE: 28000, salUS: 80000, shift: 0.15, tech: 0.7, sens: 2 },
  { id: 'pr', name: 'Procurement', transactional: 1, target: 0, ramp: mkRamp([0.25, 0.6, 0.9, 1]), salIN: 14500, salAE: 32000, salUS: 90000, shift: 0.15, tech: 0.8, sens: 1 },
  { id: 'ito', name: 'IT operations and infrastructure', transactional: 1, target: 0, ramp: mkRamp([0.25, 0.6, 0.9, 1]), salIN: 17500, salAE: 34000, salUS: 100000, shift: 0.5, tech: 1.1, sens: 2 },
  { id: 'app', name: 'Application development', transactional: 0, target: 0, ramp: mkRamp([0.2, 0.5, 0.8, 1]), salIN: 30000, salAE: 50000, salUS: 135000, shift: 0.1, tech: 1.3, sens: 1 },
  { id: 'eng', name: 'Engineering and R&D', transactional: 0, target: 0, ramp: mkRamp([0.15, 0.4, 0.7, 0.9, 1]), salIN: 38000, salAE: 58000, salUS: 150000, shift: 0.1, tech: 1.5, sens: 1 },
  { id: 'dat', name: 'Data, analytics and AI', transactional: 0, target: 0, ramp: mkRamp([0.15, 0.4, 0.7, 0.9, 1]), salIN: 42000, salAE: 60000, salUS: 160000, shift: 0.1, tech: 1.6, sens: 3 },
  { id: 'cyb', name: 'Cybersecurity', transactional: 0, target: 0, ramp: mkRamp([0.2, 0.5, 0.8, 1]), salIN: 36000, salAE: 62000, salUS: 150000, shift: 0.3, tech: 1.4, sens: 3 },
];

export const defaultDests = (): DestLib[] => [
  {
    id: 'IN', name: 'India', benefits: 0.14, bonus: 0.10, wageInfl: 0.09, rentEsc: 0.05, fxDrift: 0.025, attr: 0.16,
    recruitFee: 0.10, training: 0.02, onboard: 150, sqftSeat: 65, cam: 0.20, utilities: 330, housekeeping: 240, landscaping: 45,
    cafeteria: 650, transport: 750, cowork: 1800, fitout: 1400, itSetup: 900, entity: 90000, legal: 85000, leadership: 260000,
    ga: 120000, device: 1200, software: 1200, cloud: 700, network: 400, tpMarkup: 0.18, incentive: 0, fteRatio: 1.2,
  },
  {
    id: 'AE', name: 'UAE', benefits: 0.12, bonus: 0.08, wageInfl: 0.04, rentEsc: 0.04, fxDrift: 0.0, attr: 0.12,
    recruitFee: 0.16, training: 0.025, onboard: 1300, sqftSeat: 70, cam: 0.15, utilities: 520, housekeeping: 380, landscaping: 70,
    cafeteria: 900, transport: 150, cowork: 5500, fitout: 3000, itSetup: 1400, entity: 140000, legal: 110000, leadership: 420000,
    ga: 150000, device: 1400, software: 1200, cloud: 700, network: 450, tpMarkup: 0.10, incentive: 0, fteRatio: 1.1,
  },
];

const IN_TAX = 0.2517;
export const defaultCities = (): City[] => [
  { country: 1, name: 'Bengaluru', rent: 14.5, salIdx: 1.0, attrAdj: 0.02, tax: IN_TAX, talent: 10, tier: 1 },
  { country: 1, name: 'Hyderabad', rent: 11.5, salIdx: 0.95, attrAdj: 0.0, tax: IN_TAX, talent: 9, tier: 1 },
  { country: 1, name: 'Pune', rent: 10.5, salIdx: 0.92, attrAdj: 0.0, tax: IN_TAX, talent: 8, tier: 1 },
  { country: 1, name: 'Chennai', rent: 11.0, salIdx: 0.92, attrAdj: -0.01, tax: IN_TAX, talent: 8, tier: 1 },
  { country: 1, name: 'Delhi NCR (Gurugram, Noida)', rent: 15.0, salIdx: 1.02, attrAdj: 0.02, tax: IN_TAX, talent: 8, tier: 1 },
  { country: 1, name: 'Mumbai', rent: 20.0, salIdx: 1.05, attrAdj: 0.01, tax: IN_TAX, talent: 7, tier: 1 },
  { country: 1, name: 'Tier-2 (Coimbatore, Kochi, Ahmedabad)', rent: 7.0, salIdx: 0.78, attrAdj: -0.02, tax: IN_TAX, talent: 5, tier: 2 },
  { country: 2, name: 'Dubai mainland (Business Bay, JLT)', rent: 32, salIdx: 1.0, attrAdj: 0.0, tax: 0.09, talent: 8, tier: 1 },
  { country: 2, name: 'Dubai free zone (Internet City, DMCC)', rent: 40, salIdx: 1.02, attrAdj: 0.0, tax: 0.0, talent: 8, tier: 1 },
  { country: 2, name: 'Dubai DIFC', rent: 70, salIdx: 1.12, attrAdj: 0.01, tax: 0.0, talent: 9, tier: 1 },
  { country: 2, name: 'Abu Dhabi (ADGM, Masdar)', rent: 38, salIdx: 1.0, attrAdj: 0.0, tax: 0.0, talent: 6, tier: 1 },
  { country: 2, name: 'Abu Dhabi mainland', rent: 30, salIdx: 0.98, attrAdj: 0.0, tax: 0.09, talent: 6, tier: 1 },
  { country: 2, name: 'Sharjah', rent: 17, salIdx: 0.88, attrAdj: -0.01, tax: 0.09, talent: 4, tier: 2 },
  { country: 2, name: 'Ras Al Khaimah', rent: 12, salIdx: 0.82, attrAdj: -0.01, tax: 0.0, talent: 3, tier: 2 },
];

export const defaultOrigins = (): Origin[] => [
  { name: 'United States', mult: 1.0, burden: 0.28, bonus: 0.10, infl: 0.035, facilities: 11000, tech: 4800, sevMonths: 3, taxRate: 0.25 },
  { name: 'United Kingdom', mult: 0.78, burden: 0.20, bonus: 0.08, infl: 0.035, facilities: 9500, tech: 4200, sevMonths: 4, taxRate: 0.25 },
  { name: 'Western Europe', mult: 0.85, burden: 0.30, bonus: 0.08, infl: 0.03, facilities: 9500, tech: 4300, sevMonths: 8, taxRate: 0.28 },
  { name: 'Gulf region (UAE, KSA)', mult: 0.55, burden: 0.12, bonus: 0.08, infl: 0.035, facilities: 8000, tech: 4000, sevMonths: 3, taxRate: 0.09 },
  { name: 'India (existing offshore centre)', mult: 0.20, burden: 0.14, bonus: 0.10, infl: 0.065, facilities: 3000, tech: 2500, sevMonths: 6, taxRate: 0.2517 },
];

export const defaultModels = (): ModelDef[] => [
  { name: 'Captive (build-own-operate)', setupShare: 1.0, markup: 0, feeYears: 0, transferYear: 0, transferMult: 0, transitionPct: 0, delay: 6, overlap: 4, ownShare: 1, ownedFrom: 1, hybrid: 0, cowork: 0, control: 5, speed: 2, risk: 3 },
  { name: 'Build-operate-transfer (BOT)', setupShare: 0.15, markup: 0.12, feeYears: 3, transferYear: 3, transferMult: 2.0, transitionPct: 0.05, delay: 3, overlap: 3.5, ownShare: 0.35, ownedFrom: 4, hybrid: 0, cowork: 0, control: 3, speed: 4, risk: 4 },
  { name: 'Assisted build-out', setupShare: 0.8, markup: 0.06, feeYears: 1, transferYear: 0, transferMult: 0, transitionPct: 0.03, delay: 4, overlap: 4, ownShare: 1, ownedFrom: 1, hybrid: 0, cowork: 0, control: 5, speed: 3, risk: 4 },
  { name: 'Joint venture', setupShare: 0.5, markup: 0.08, feeYears: 5, transferYear: 5, transferMult: 3.0, transitionPct: 0.04, delay: 5, overlap: 4, ownShare: 0.5, ownedFrom: 6, hybrid: 0, cowork: 0, control: 3, speed: 3, risk: 3 },
  { name: 'Managed service (outsourced)', setupShare: 0, markup: 0.22, feeYears: 10, transferYear: 0, transferMult: 0, transitionPct: 0.15, delay: 2, overlap: 3, ownShare: 0.1, ownedFrom: 99, hybrid: 0, cowork: 1, control: 1, speed: 5, risk: 3 },
  { name: 'Hybrid (captive core, vendor for routine work)', setupShare: 0.6, markup: 0.18, feeYears: 10, transferYear: 0, transferMult: 0, transitionPct: 0.08, delay: 4, overlap: 3.5, ownShare: 1, ownedFrom: 1, hybrid: 1, cowork: 0, control: 4, speed: 3, risk: 3 },
  { name: 'Virtual GCC (GCC-as-a-service)', setupShare: 0.1, markup: 0.15, feeYears: 10, transferYear: 0, transferMult: 0, transitionPct: 0.08, delay: 1, overlap: 3, ownShare: 0.2, ownedFrom: 99, hybrid: 0, cowork: 1, control: 2, speed: 5, risk: 3 },
];

export const defaultScenarios = (): Scenario[] => [
  { name: 'Bear', wageAdj: 0.03, attrAdj: 0.05, delayAdj: 3, hireAch: 0.85, overrun: 0.10, rentAdj: 0.02, fxAdj: -0.01 },
  { name: 'Base', wageAdj: 0, attrAdj: 0, delayAdj: 0, hireAch: 1.0, overrun: 0.03, rentAdj: 0, fxAdj: 0 },
  { name: 'Bull', wageAdj: -0.01, attrAdj: -0.03, delayAdj: -1, hireAch: 1.0, overrun: 0.0, rentAdj: -0.01, fxAdj: 0.005 },
];

const lev = (a: number[]): number[] => {
  const r = [...a];
  while (r.length < 10) r.push(r[r.length - 1]);
  return r;
};
export const defaultLevers = (): Levers => ({
  auto: lev([0, 0, 0.03, 0.06, 0.09, 0.11, 0.12]),
  pyr: lev([0, 0.01, 0.02, 0.03, 0.04]),
  t2: lev([0, 0, 0.05, 0.10, 0.15]),
  seats: lev([0, 0.03, 0.06, 0.10, 0.12]),
  vendor: lev([0, 0.02, 0.04, 0.06, 0.08]),
  tier2Idx: 0.80,
});

export const LEVER_LABELS: { k: keyof Omit<Levers, 'tier2Idx'>; label: string; note: string }[] = [
  { k: 'auto', label: 'Automation and AI (fewer FTE for the same work)', note: 'Share of FTE no longer needed' },
  { k: 'pyr', label: 'Pyramid and span of control', note: 'Share of people cost saved by a healthier junior to senior mix' },
  { k: 't2', label: 'Shift to a Tier-2 or lower-cost location', note: 'Share of FTE moved to the cheaper location' },
  { k: 'seats', label: 'Seat optimisation (hybrid working)', note: 'Share of seats released' },
  { k: 'vendor', label: 'Vendor and licence consolidation', note: 'Share of software, cloud and network cost saved' },
];

export const defaultGlobals = (): Globals => ({
  discount: 0.10, contingency: 0.10, pmo: 0.06, displaced: 0.70, retention: 0.10, kt: 3000, recovUplift: 0.10,
  techInfl: 0.025, rampLoss: 0.12, seatRatio: 0.75, levOn: 1, pillar2: 0, scale: 1, regulated: 0, screen: 1,
});

export function defaultInputs(): Inputs {
  const funcs = defaultFuncs();
  const mix: Record<string, number> = { fa: 120, hr: 30, pr: 30, ito: 80, app: 120, eng: 60, dat: 40, cyb: 20 };
  funcs.forEach((f) => (f.target = mix[f.id] ?? 0));
  return {
    name: 'GCC business case',
    dest: 1,
    origin: 1,
    model: 1,
    scenario: 2,
    picks: [{ c1: 2, c2: 0, share: 0.3 }, { c1: 2, c2: 0, share: 0.3 }],
    g: defaultGlobals(),
    funcs,
    dests: defaultDests(),
    cities: defaultCities(),
    origins: defaultOrigins(),
    models: defaultModels(),
    scenarios: defaultScenarios(),
    levers: defaultLevers(),
    weights: { cost: 0.4, speed: 0.2, control: 0.25, risk: 0.15 },
  };
}

export const FUNC_IDS = ['cs', 'fa', 'hr', 'pr', 'ito', 'app', 'eng', 'dat', 'cyb'];
export const DEST_NAMES = ['India', 'UAE'];
export const SCENARIO_NAMES = ['Bear', 'Base', 'Bull'];
