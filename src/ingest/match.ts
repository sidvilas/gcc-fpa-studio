// Rule-based matching of free-text labels to the nine functions in the model. No AI, no network.

type Rule = [RegExp, number];

const RULES: Record<string, Rule[]> = {
  fa: [
    [/\bfinanc\w*|finanz\w*|buchhalt\w*|comptab\w*|contabilidad|finanzas|boekhoud\w*/, 3], [/\baccount(?:s|ing|ant|ants)\b/, 3], [/\b(?:payables?|receivables?)\b/, 3], [/\b(?:ap|ar)\b/, 2],
    [/\b(?:r2r|p2p|o2c|fpa|fna|gl|fin|fa|gbs)\b/, 3],
    [/record to report|procure to pay|order to cash|general ledger|treasury|controller|billing|collections?|credit control|intercompany|reconcil\w*|\btax(?:ation)?\b|statutory|consolidation|fixed assets?|cash application|expense|invoice|invoicing/, 2],
    [/\baudit\b/, 1],
  ],
  hr: [
    [/\bhuman\b|\bhr\b|\bhris\b|hrops|people (?:ops|operations|services|team|partner)|personal\w*|ressources humaines|\brrhh\b|recursos humanos|personeel\w*/, 3],
    [/talent|recruit\w*|onboarding|payroll|compensation|benefits|employee (?:services|experience|lifecycle|relations)|learning|training|\blnd\b|workforce|\bta\b|\bl d\b/, 2],
  ],
  pr: [
    [/procure\w*|sourcing|purchas\w*|\bsrm\b|supplier|vendor management|category management|buyer|spend|einkauf|achats|compras|adquisiciones|inkoop/, 3],
    [/contracts?|supply chain|logistics|catalog\w*/, 1],
  ],
  ito: [
    [/it betrieb|\bit (?:ops|operations|support|service|services|infra|infrastructure)\b|infrastructure|\binfra\b|service desk|help ?desk|\bnoc\b|devops|\bsre\b|end user|desktop|cloud (?:ops|operations|engineering)|itsm|production support|application support|app support|sysadmin|system admin|systems administration|database admin\w*|\bdba\b|technology operations|tech ops|network (?:ops|operations|admin\w*|engineer\w*)/, 3],
  ],
  app: [
    [/software engineering|application (?:dev\w*|engineering)|app dev\w*|software dev\w*/, 4],
    [/developers?|full ?stack|front ?end|back ?end|\bjava\b|dotnet|\bnet dev|mobile|\bqa\b|testing|quality assurance|sdet|\berp\b|salesforce|\bsap\b|digital|web dev\w*|programmers?|coding|solutions? (?:delivery|engineering)|it delivery|enterprise applications?/, 3],
    [/software|application|\bapps?\b|technology|\bit\b/, 1],
  ],
  eng: [
    [/engineering|\brnd\b|research|product (?:dev\w*|design|engineering)|embedded|mechanical|electrical|hardware|silicon|vlsi|design cent\w+|innovation|\blab\b|firmware|platform eng\w*/, 3],
  ],
  dat: [
    [/data (?:engineer\w*|scien\w*|analy\w*|platform|office)/, 5],
    [/\bdata\b|analytics?|\bai\b|machine learning|\bml\b|\bbi\b|business intelligence|\bmis\b|reporting|insights?|gen ?ai|artificial|dwh|warehouse|\betl\b|decision science/, 3],
  ],
  cyb: [
    [/cyber\w*|infosec|information security|\bsoc\b|security (?:ops|operations|engineering|analyst|architect\w*)|\biam\b|identity|\bgrc\b|vulnerab\w*|pen ?test\w*|threat|\bciso\b|appsec|secops/, 3],
    [/security/, 1.5],
  ],
  cs: [
    [/kundenservice|kundendienst|service client\w*|atencion al cliente|servicio al cliente|klantenservice|customer (?:service|services|support|care|experience|success|operations|ops)|contact cent\w+|call cent\w+|help ?line|\bcx\b|client services?|service delivery|tele ?(?:sales|marketing)|inbound|outbound|chat support|back office|\bbpo\b|\bbpm\b|order management|claims?|customer onboarding|complaints?|technical support|tier ?[12] support/, 3],
  ],
};

export const FN_NAMES: Record<string, string> = {
  cs: 'customer service', fa: 'finance and accounting', hr: 'hr operations', pr: 'procurement', ito: 'it operations and infrastructure',
  app: 'application development', eng: 'engineering and r and d', dat: 'data analytics and ai', cyb: 'cybersecurity',
};

export const norm = (s: string): string =>
  s.toLowerCase()
    .replace(/\bfp\s*&\s*a\b/g, 'fpa').replace(/\bf\s*&\s*a\b/g, 'fna').replace(/\br\s*&\s*d\b/g, 'rnd').replace(/\bl\s*&\s*d\b/g, 'lnd')
    .replace(/\ba\s*\/\s*p\b/g, 'ap').replace(/\ba\s*\/\s*r\b/g, 'ar')
    .replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

const VOCAB = ['finance', 'financial', 'accounting', 'accounts', 'payable', 'receivable', 'payroll', 'human', 'resources', 'recruitment', 'procurement', 'sourcing', 'purchasing', 'infrastructure', 'application', 'applications', 'development', 'developer', 'engineering', 'analytics', 'security', 'cybersecurity', 'customer', 'operations', 'research', 'support', 'software'];

function lev(a: string, b: string): number {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...new Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

function score(t: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, rules] of Object.entries(RULES)) {
    let s = 0;
    for (const [re, w] of rules) if (re.test(t)) s += w;
    if (s > 0) out[id] = s;
  }
  return out;
}

export interface FnMatch { id: string | null; conf: number; alt: string[]; fixed?: boolean }

export function matchFunction(label: string): FnMatch {
  let t = norm(label);
  if (!t) return { id: null, conf: 0, alt: [] };
  for (const [id, nm] of Object.entries(FN_NAMES)) if (t === nm) return { id, conf: 1, alt: [] };
  let sc = score(t);
  let fixed = false;
  if (!Object.keys(sc).length) {
    // typo repair: replace tokens that are one or two edits from a known word
    const toks = t.split(' ').map((w) => {
      if (w.length < 4) return w;
      let best = w, bd = 9;
      for (const v of VOCAB) { const d = lev(w, v); if (d < bd && d <= (w.length >= 8 ? 2 : 1)) { bd = d; best = v; } }
      if (best !== w) fixed = true;
      return best;
    });
    if (fixed) { t = toks.join(' '); sc = score(t); }
  }
  const ranked = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  if (!ranked.length || ranked[0][1] < 1.5) return { id: null, conf: 0, alt: ranked.map((r) => r[0]) };
  const [id, s1] = ranked[0];
  const s2 = ranked[1]?.[1] ?? 0;
  let conf = Math.min(0.96, 0.55 + 0.1 * s1);
  if (s2 > 0) conf -= 0.25 * (s2 / s1);
  if (fixed) conf -= 0.1;
  return { id, conf: Math.max(0.3, conf), alt: ranked.slice(1).map((r) => r[0]), fixed };
}
