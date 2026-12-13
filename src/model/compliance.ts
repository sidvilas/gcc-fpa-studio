import type { Inputs } from './types';

// Compliance screen. It does not change any cost number. It answers a different question:
// "is this operating model one a compliance team would sign off for this scope?"

export type Fit = 'ok' | 'caution' | 'no';
export type Status = 'ok' | 'caution' | 'excluded';

export const SENS_LABEL = ['', 'Low', 'Medium', 'High'];
export const SENS_HELP = [
  '',
  'Routine work with little regulated or personal data. Can usually sit with a provider.',
  'Handles personal data or internal controls. A provider is possible with contract and audit safeguards.',
  'Regulated data, financial reporting, security operations or customer records. Regulators and auditors expect direct control.',
];

// Suitability of each operating model (rows, in library order) for work of low, medium and high sensitivity.
const FIT: Fit[][] = [
  ['ok', 'ok', 'ok'],           // Captive
  ['ok', 'ok', 'caution'],      // BOT
  ['ok', 'ok', 'ok'],           // Assisted build-out
  ['ok', 'caution', 'caution'], // Joint venture
  ['ok', 'caution', 'no'],      // Managed service
  ['ok', 'ok', 'caution'],      // Hybrid
  ['ok', 'caution', 'no'],      // Virtual GCC
];

// Why, in plain words, for medium and high sensitivity. Low sensitivity never needs a reason.
const WHY: Record<number, [string, string]> = {
  0: ['', 'You own the entity, the people and the data. This is the model compliance teams find easiest to approve.'],
  1: ['', 'The provider runs the centre and employs the staff until transfer. Regulated data sits with a third party for years, and many regulators treat that as outsourcing that needs approval, audit rights and an exit plan.'],
  2: ['', 'You own the entity and employ the staff. The provider helps with setup, so confirm its access to premises and systems.'],
  3: ['Shared ownership means shared control of data and decisions. Check partner access and who is accountable to the regulator.', 'A partner has a say over regulated data and decisions. Regulators usually want one accountable owner.'],
  4: ['A third party handles personal data and controls. It needs contract safeguards, audit rights and an exit plan.', 'A third party processes regulated data or runs key controls. Many banks, insurers and auditors will not approve this, or only with regulator notification and heavy oversight.'],
  5: ['', 'Only the captive core can hold this work. The vendor must be limited to routine, low-sensitivity tasks.'],
  6: ['The provider\'s entity and shared infrastructure hold your data. Needs strong contract controls and exit rights.', 'Your regulated work runs on a provider\'s entity and shared infrastructure. Usually not approvable for regulated data.'],
};

export const EXCLUDE_SHARE = 0.15; // exclude a model when this share of FTE sits where it is not advised
export const CAUTION_SHARE = 0.25;

/** Sensitivity actually used: the regulated-industry switch raises every function by one level (max High). */
export const effSens = (inp: Inputs, i: number): number => Math.min(3, Math.max(1, Math.round(inp.funcs[i].sens || 1)) + (inp.g.regulated ? 1 : 0));

export interface FuncFit { id: string; name: string; fte: number; sens: number; fit: Fit; why: string }
export interface ModelCheck {
  model: number;
  name: string;
  status: Status;
  noShare: number;
  cautionShare: number;
  items: FuncFit[];
  summary: string;
}

const ftes = (inp: Inputs): number[] => inp.funcs.map((f) => Math.max(0, f.target) * inp.g.scale);

export function checkModel(inp: Inputs, model: number): ModelCheck {
  const fte = ftes(inp);
  const total = fte.reduce((a, b) => a + b, 0);
  const items: FuncFit[] = inp.funcs.map((f, i) => {
    const sens = effSens(inp, i);
    const fit = FIT[model - 1]?.[sens - 1] ?? 'ok';
    const why = fit === 'ok' ? '' : (WHY[model - 1]?.[sens === 3 ? 1 : 0] || WHY[model - 1]?.[1] || '');
    return { id: f.id, name: f.name, fte: fte[i], sens, fit, why };
  }).filter((x) => x.fte > 0);
  const share = (k: Fit): number => (total > 0 ? items.filter((x) => x.fit === k).reduce((a, b) => a + b.fte, 0) / total : 0);
  const noShare = share('no'), cautionShare = share('caution');
  let status: Status = 'ok';
  if (noShare >= EXCLUDE_SHARE) status = 'excluded';
  else if (noShare > 0 || cautionShare >= CAUTION_SHARE) status = 'caution';
  const name = inp.models[model - 1].name;
  const list = (k: Fit): string => items.filter((x) => x.fit === k).map((x) => `${x.name.toLowerCase()} (${Math.round(x.fte)})`).join(', ');
  let summary = 'No compliance concern for this scope.';
  if (status === 'excluded') summary = `Not advised: ${Math.round(noShare * 100)}% of the scope sits where this model is a problem, namely ${list('no')}.`;
  else if (status === 'caution') summary = noShare > 0
    ? `Use with care: ${list('no')} would need to stay outside this model.`
    : `Use with care: ${Math.round(cautionShare * 100)}% of the scope needs extra safeguards (${list('caution')}).`;
  return { model, name, status, noShare, cautionShare, items, summary };
}

export function checkAll(inp: Inputs): ModelCheck[] {
  return inp.models.map((_, i) => checkModel(inp, i + 1));
}

/** A model is held back from the recommendation only when screening is on. */
export const isBlocked = (inp: Inputs, c: ModelCheck): boolean => !!inp.g.screen && c.status === 'excluded';

export const STATUS_LABEL: Record<Status, string> = { ok: 'Suitable', caution: 'Use with care', excluded: 'Not advised' };
