// Core types for GCC FP&A Studio. All money is USD per year unless stated.

export interface FuncDef {
  id: string;
  name: string;
  transactional: number; // 1 = routine, process-led work (can sit with a vendor in the hybrid model)
  target: number; // steady-state FTE
  ramp: number[]; // share of target reached at the end of Y1..Y10
  salIN: number; // base salary in India, USD
  salAE: number; // base salary in the UAE, USD
  salUS: number; // base salary onshore (US reference), USD
  shift: number; // share of staff on shifts (drives transport cost)
  tech: number; // technology intensity factor
  sens: number; // compliance sensitivity of the work: 1 low, 2 medium, 3 high
}

export interface DestLib {
  id: string;
  name: string;
  benefits: number; // statutory + benefits as share of salary
  bonus: number;
  wageInfl: number;
  rentEsc: number;
  fxDrift: number; // yearly local currency depreciation vs USD
  attr: number; // base attrition
  recruitFee: number; // agency / sourcing cost as share of salary
  training: number;
  onboard: number; // per hire: visas, checks, kit, per hire USD
  sqftSeat: number;
  cam: number; // common area maintenance as share of rent
  utilities: number; // per seat
  housekeeping: number; // housekeeping and security per seat
  landscaping: number; // landscaping and grounds per seat
  cafeteria: number; // per FTE
  transport: number; // per shift FTE
  cowork: number; // all-in serviced seat price
  fitout: number; // per seat
  itSetup: number; // per seat
  entity: number; // entity, licences, tax and legal setup
  legal: number; // yearly audit, compliance, transfer pricing documentation
  leadership: number; // site leadership team yearly
  ga: number; // yearly insurance and admin
  device: number; // laptop per FTE (3 year life)
  software: number;
  cloud: number;
  network: number;
  tpMarkup: number; // cost-plus markup the parent pays the centre
  incentive: number; // capex incentive share
  fteRatio: number; // centre FTE needed per onshore FTE for the same work
}

export interface City {
  country: number; // 1 India, 2 UAE
  name: string;
  rent: number; // USD per sq ft per year
  salIdx: number;
  attrAdj: number;
  tax: number; // corporate tax rate that applies to the centre's profit
  talent: number; // 1-10 talent depth
  tier: number;
}

export interface Origin {
  name: string;
  mult: number; // salary level vs the US reference
  burden: number;
  bonus: number;
  infl: number;
  facilities: number; // per FTE per year
  tech: number; // per FTE per year
  sevMonths: number;
  taxRate: number;
}

export interface ModelDef {
  name: string;
  setupShare: number; // share of setup capex the parent funds directly
  markup: number; // provider markup on run cost
  feeYears: number; // years the provider markup applies
  transferYear: number; // year of transfer or buy-out, 0 = none
  transferMult: number; // transfer fee as a multiple of that year's provider markup
  transitionPct: number; // build or transition fee as share of Y3 run cost
  delay: number; // months before the first hires
  overlap: number; // months of dual running per transferred role
  ownShare: number; // share of site leadership and admin the parent carries
  ownedFrom: number; // first year the parent owns the entity, 99 = never
  hybrid: number;
  cowork: number;
  control: number; // 1-5, higher is better
  speed: number;
  risk: number; // 1-5, higher means lower risk
}

export interface Scenario {
  name: string;
  wageAdj: number;
  attrAdj: number;
  delayAdj: number;
  hireAch: number;
  overrun: number;
  rentAdj: number;
  fxAdj: number;
}

export interface Levers {
  auto: number[];
  pyr: number[];
  t2: number[];
  seats: number[];
  vendor: number[];
  tier2Idx: number;
}

export interface Globals {
  discount: number;
  contingency: number;
  pmo: number;
  displaced: number;
  retention: number;
  kt: number;
  recovUplift: number;
  techInfl: number;
  rampLoss: number;
  seatRatio: number;
  levOn: number;
  pillar2: number;
  scale: number;
  regulated: number; // 1 = regulated industry (banking, insurance, healthcare): raises sensitivity one level
  screen: number; // 1 = exclude operating models that are not advised for the scope from the recommendation
}

export interface CityPick {
  c1: number;
  c2: number;
  share: number;
}

export interface Weights {
  cost: number;
  speed: number;
  control: number;
  risk: number;
}

export interface Inputs {
  name: string;
  dest: number; // 1 India, 2 UAE
  origin: number; // index into origins, 1-based
  model: number; // 1-based
  scenario: number; // 1 bear, 2 base, 3 bull
  picks: CityPick[]; // one per destination
  g: Globals;
  funcs: FuncDef[];
  dests: DestLib[];
  cities: City[];
  origins: Origin[];
  models: ModelDef[];
  scenarios: Scenario[];
  levers: Levers;
  weights: Weights;
}

export const YEARS = 10;
export const MODEL_KEYS = ['captive', 'bot', 'abo', 'jv', 'managed', 'hybrid', 'virtual'] as const;
