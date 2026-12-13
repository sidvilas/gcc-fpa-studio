import type { Inputs } from './types';

// Rule-based prompt reader. No AI and no network: it looks for known words and numbers.
const FN_RULES: { id: string; re: RegExp }[] = [
  { id: 'cyb', re: /cyber|infosec|\bsoc\b|information security/ },
  { id: 'dat', re: /\bdata\b|analytics|\bai\b|machine learning|\bml\b|\bbi\b|data science/ },
  { id: 'ito', re: /it op|infrastructure|service desk|\bnoc\b|devops|\bsre\b|it support|it service/ },
  { id: 'hr', re: /\bhr\b|human resource|payroll|talent ops/ },
  { id: 'pr', re: /procure|sourcing|purchas/ },
  { id: 'fa', re: /financ|account|\bf&a\b|\bfpa\b|payable|receivable|record to report|treasury|\bgbs\b|shared service/ },
  { id: 'cs', re: /customer (service|support|care|experience)|contact cent|call cent|customer ops/ },
  { id: 'app', re: /application|app dev|software dev|developer|full.?stack|software engineering/ },
  { id: 'eng', re: /engineering|\br&d\b|product dev|platform|embedded|design/ },
];

export const IN_CITY: [RegExp, number][] = [
  [/bengaluru|bangalore/, 1], [/hyderabad/, 2], [/pune/, 3], [/chennai/, 4], [/gurugram|gurgaon|noida|delhi|\bncr\b/, 5],
  [/mumbai|navi mumbai/, 6], [/tier.?2|coimbatore|kochi|ahmedabad|indore|jaipur|nagpur/, 7],
];
export const AE_CITY: [RegExp, number][] = [
  [/difc/, 3], [/free zone|internet city|dmcc|\bdso\b|silicon oasis|media city/, 2], [/adgm|masdar/, 4],
  [/abu dhabi/, 4], [/sharjah/, 6], [/ras al khaimah|\brak\b/, 7], [/dubai/, 1],
];
export const MODELS: [RegExp, number][] = [
  [/captive|build.own.operate|\bboo\b/, 1], [/\bbot\b|build.operate.transfer/, 2], [/assisted|\babo\b/, 3],
  [/joint venture|\bjv\b/, 4], [/managed service|outsourc|\bvendor\b|\bbpo\b|\bmsp\b/, 5], [/hybrid/, 6],
  [/virtual|gcc.as.a.service|gccaas/, 7],
];

export interface NlpResult { inputs: Inputs; notes: string[] }

export function parsePrompt(text: string, base: Inputs): NlpResult {
  const t = ' ' + text.toLowerCase().replace(/[,;]/g, ' , ') + ' ';
  const inp = structuredClone(base);
  const notes: string[] = [];

  // destination and city
  let dest = 0;
  if (/\buae\b|emirates|dubai|abu dhabi|sharjah|difc|adgm/.test(t) && !/\bindia\b|bengaluru|bangalore|hyderabad|pune|chennai|gurugram|mumbai/.test(t)) dest = 2;
  else if (/\bindia\b|bengaluru|bangalore|hyderabad|pune|chennai|gurugram|gurgaon|noida|mumbai|tier.?2/.test(t) && !/\buae\b|dubai|abu dhabi|difc/.test(t)) dest = 1;
  const toMatch = /\b(?:to|in|into|at)\s+(india|the uae|uae|dubai|abu dhabi)/.exec(t);
  if (!dest && toMatch) dest = /india/.test(toMatch[1]) ? 1 : 2;
  if (dest) { inp.dest = dest; notes.push(`Destination: ${dest === 1 ? 'India' : 'UAE'}`); }
  const rules = inp.dest === 1 ? IN_CITY : AE_CITY;
  for (const [re, idx] of rules) {
    if (re.test(t)) {
      inp.picks[inp.dest - 1] = { c1: idx, c2: 0, share: 0 };
      notes.push(`City: ${inp.cities[(inp.dest - 1) * 7 + idx - 1].name}`);
      break;
    }
  }

  // where the work sits today
  const from = /(?:from|currently in|today in|parent in|based in|hq in)\s+(?:the\s+)?([a-z .]+?)(?:\s+(?:to|into|and|for|with|in)\b|\s*,|\s*$)/.exec(t);
  const originText = from ? from[1] : t.replace(/\b(?:to|in|into|at)\s+(?:the\s+)?(?:india|uae|dubai|abu dhabi|[a-z]+)\b/g, ' ');
  const orig: [RegExp, number][] = [
    [/\bindia\b/, 5], [/gulf|saudi|ksa|middle east|qatar|kuwait|bahrain|oman/, 4],
    [/europe|german|france|french|netherlands|dutch|ireland|spain|spanish|italy|italian|swiss|nordic|sweden|swedish/, 3],
    [/\buk\b|united kingdom|britain|british|london|england/, 2], [/\bus\b|\busa\b|united states|america|u\.s\./, 1],
  ];
  for (const [re, idx] of orig) {
    if (re.test(originText)) {
      if (idx === 5 && !from && !(inp.dest === 2 && /existing india|india centre|india center|indian centre|current(ly)? in india/.test(t))) continue;
      inp.origin = idx;
      notes.push(`Work sits today in: ${inp.origins[idx - 1].name}`);
      break;
    }
  }

  // operating model
  for (const [re, idx] of MODELS) {
    if (re.test(t)) { inp.model = idx; notes.push(`Operating model: ${inp.models[idx - 1].name}`); break; }
  }

  // scenario
  if (/\bbear\b|downside|conservative|pessimistic/.test(t)) { inp.scenario = 1; notes.push('Scenario: Bear'); }
  else if (/\bbull\b|upside|optimistic/.test(t)) { inp.scenario = 3; notes.push('Scenario: Bull'); }
  else if (/\bbase case\b|\bbase\b/.test(t)) { inp.scenario = 2; notes.push('Scenario: Base'); }

  // headcount by function
  const found: Record<string, number> = {};
  const numFirst = /(\d[\d,]*)\s*(?:fte|people|staff|employees|seats|heads|headcount)?\s*(?:in|of|for)?\s*([a-z&][a-z& /-]{2,40})/g;
  let mm: RegExpExecArray | null;
  const mentioned: string[] = [];
  for (const rule of FN_RULES) if (rule.re.test(t)) mentioned.push(rule.id);
  while ((mm = numFirst.exec(t))) {
    const n = parseInt(mm[1].replace(/,/g, ''), 10);
    if (!n || n > 20000) continue;
    const label = mm[2];
    const rule = FN_RULES.find((r) => r.re.test(label));
    if (rule && !(rule.id in found)) found[rule.id] = n;
  }
  const totalM = /(\d[\d,]*)\s*[- ]?(?:fte|people|staff|employees|seats|heads|headcount|person)\b/.exec(t) ?? /(\d[\d,]*)\D{0,70}?\b(?:fte|people|staff|employees|seats|headcount)\b/.exec(t);
  const total = totalM ? parseInt(totalM[1].replace(/,/g, ''), 10) : 0;
  if (Object.keys(found).length === 1 && mentioned.length > 1 && total && Object.values(found)[0] === total) {
    const each = Math.round(total / mentioned.length);
    inp.funcs.forEach((f) => (f.target = mentioned.includes(f.id) ? each : 0));
    notes.push(`${total} FTE split evenly across ${inp.funcs.filter((f) => f.target > 0).map((f) => f.name).join(', ')}`);
  } else if (Object.keys(found).length) {
    inp.funcs.forEach((f) => (f.target = found[f.id] ?? 0));
    notes.push('Headcount by function: ' + inp.funcs.filter((f) => f.target > 0).map((f) => `${f.name} ${f.target}`).join(', '));
  } else if (mentioned.length && total) {
    const each = Math.round(total / mentioned.length);
    inp.funcs.forEach((f) => (f.target = mentioned.includes(f.id) ? each : 0));
    notes.push(`${total} FTE split evenly across ${mentioned.length} functions`);
  } else if (mentioned.length) {
    const cur = inp.funcs.reduce((a, f) => a + f.target, 0) || 400;
    const each = Math.round(cur / mentioned.length);
    inp.funcs.forEach((f) => (f.target = mentioned.includes(f.id) ? each : 0));
    notes.push(`Functions: ${inp.funcs.filter((f) => f.target > 0).map((f) => f.name + ' ' + f.target).join(', ')}`);
  } else if (total) {
    const cur = inp.funcs.reduce((a, f) => a + f.target, 0) || 1;
    inp.funcs.forEach((f) => (f.target = Math.round((f.target * total) / cur)));
    notes.push(`Headcount scaled to about ${total} FTE, keeping the current function mix`);
  }

  // switches and numbers
  if (/no levers|without (?:optimi[sz]ation|levers)|no optimi[sz]ation/.test(t)) { inp.g.levOn = 0; notes.push('Optimisation levers off'); }
  if (/with (?:optimi[sz]ation|levers)|cost optimi[sz]ation/.test(t)) { inp.g.levOn = 1; notes.push('Optimisation levers on'); }
  if (/pillar two|pillar 2|global minimum tax/.test(t)) { inp.g.pillar2 = 1; notes.push('Pillar Two minimum tax applied'); }
  const disc = /discount rate (?:of )?(\d+(?:\.\d+)?)\s*%/.exec(t);
  if (disc) { inp.g.discount = parseFloat(disc[1]) / 100; notes.push(`Discount rate ${disc[1]}%`); }
  const attr = /attrition (?:of |at )?(\d+(?:\.\d+)?)\s*%/.exec(t);
  if (attr) { inp.dests[inp.dest - 1].attr = parseFloat(attr[1]) / 100; notes.push(`Attrition ${attr[1]}%`); }
  const mk = /(?:markup|margin|cost.plus) (?:of |at )?(\d+(?:\.\d+)?)\s*%/.exec(t);
  if (mk) { inp.models[inp.model - 1].markup = parseFloat(mk[1]) / 100; notes.push(`Provider markup ${mk[1]}%`); }
  const disp = /(\d+(?:\.\d+)?)\s*%\s*(?:of )?(?:roles )?(?:displaced|laid off|redundan)/.exec(t);
  if (disp) { inp.g.displaced = parseFloat(disp[1]) / 100; notes.push(`${disp[1]}% of roles displaced onshore`); }

  if (/\b(?:bank|banks|banking|insurer|insurance|reinsur\w*|regulated|fintech|healthcare|hospital|pharma\w*)\b/.test(t) && !/\bnot regulated\b|\bnon.?regulated\b/.test(t)) { inp.g.regulated = 1; notes.push('Regulated industry: sensitivity of every function raised one level'); }
  if (!notes.length) notes.push('No known words found. Try: "Move 300 finance and IT operations FTE from the UK to Pune as a BOT".');
  return { inputs: inp, notes };
}


// ---------- small matchers reused by the file reader ----------
export const ORIGIN_RULES: [RegExp, number][] = [
  [/\bindia\b/, 5], [/gulf|saudi|ksa|middle east|qatar|kuwait|bahrain|oman|\buae\b|dubai/, 4],
  [/europe|german|france|french|netherlands|dutch|ireland|spain|spanish|italy|italian|swiss|nordic|sweden|swedish|belgium|poland|portugal|austria|denmark|norway/, 3],
  [/\buk\b|united kingdom|britain|british|london|england|scotland/, 2], [/\bus\b|\busa\b|united states|america|u\.s\.|canada|north america|new york|california|texas/, 1],
];
export const matchDest = (t: string): number => {
  const s = t.toLowerCase();
  const ae = /\buae\b|emirates|dubai|abu dhabi|sharjah|difc|adgm|\brak\b|ras al khaimah/.test(s);
  const inn = /\bindia\b|bengaluru|bangalore|hyderabad|pune|chennai|gurugram|gurgaon|noida|mumbai|delhi|tier.?2/.test(s);
  return ae && !inn ? 2 : inn && !ae ? 1 : 0;
};
export const matchCity = (t: string): { dest: number; idx: number } | null => {
  const s = t.toLowerCase();
  for (const [re, idx] of IN_CITY) if (re.test(s)) return { dest: 1, idx };
  for (const [re, idx] of AE_CITY) if (re.test(s)) return { dest: 2, idx };
  return null;
};
export const matchOrigin = (t: string): number => { const s = t.toLowerCase(); for (const [re, idx] of ORIGIN_RULES) if (re.test(s)) return idx; return 0; };
export const matchModel = (t: string): number => { const s = t.toLowerCase(); for (const [re, idx] of MODELS) if (re.test(s)) return idx; return 0; };
export const matchScenario = (t: string): number => {
  const s = t.toLowerCase();
  if (/\bbear\b|downside|conservative|pessimistic|worst/.test(s)) return 1;
  if (/\bbull\b|upside|optimistic|best/.test(s)) return 3;
  if (/\bbase\b|central|expected|most likely/.test(s)) return 2;
  return 0;
};
/** 1 = regulated industry, 0 = not, -1 = cannot tell */
export const matchRegulated = (t: string): number => {
  const s = t.toLowerCase();
  if (/\b(?:bank|banking|insurance|insurer|reinsur\w*|financial services|capital markets|asset management|wealth|fintech|payments?|broker\w*|healthcare|health care|hospital|pharma\w*|life sciences|medical|biotech|regulated)\b/.test(s)) return /\bnot regulated\b|\bnon.?regulated\b/.test(s) ? 0 : 1;
  if (/^(?:y|yes|true|1)$/.test(s.trim())) return 1;
  if (/^(?:n|no|false|0|none|not regulated|non.?regulated)$/.test(s.trim())) return 0;
  if (/retail|consumer|manufactur|software|saas|technology|logistics|media|fmcg|cpg|automotive|energy|telecom|travel|hospitality/.test(s)) return 0;
  return -1;
};
