import { defaultInputs } from './library';
import type { Inputs } from './types';

export interface Sample { id: string; name: string; blurb: string; make: () => Inputs }

function set(inp: Inputs, mix: Record<string, number>): void {
  inp.funcs.forEach((f) => (f.target = mix[f.id] ?? 0));
}

export const SAMPLES: Sample[] = [
  {
    id: 'retail-gbs', name: 'US retailer: shared services and customer care in India',
    blurb: '600 FTE across customer service, finance, HR, procurement and IT operations. Hyderabad, build-operate-transfer.',
    make: () => {
      const i = defaultInputs();
      i.name = 'US retailer GBS in India';
      i.origin = 1; i.dest = 1; i.model = 2;
      i.picks[0] = { c1: 2, c2: 7, share: 0.25 };
      set(i, { cs: 220, fa: 160, hr: 50, pr: 40, ito: 90, app: 40 });
      return i;
    },
  },
  {
    id: 'bank-uae', name: 'European bank: technology and risk centre in Dubai',
    blurb: '350 FTE in application development, engineering, data, cyber, IT operations and finance. DIFC, captive.',
    make: () => {
      const i = defaultInputs();
      i.name = 'European bank GCC in Dubai';
      i.origin = 3; i.dest = 2; i.model = 1;
      i.picks[1] = { c1: 3, c2: 0, share: 0 };
      set(i, { app: 120, eng: 60, dat: 60, cyb: 40, ito: 40, fa: 30 });
      i.g.regulated = 1;
      return i;
    },
  },
  {
    id: 'gulf-ssc', name: 'Gulf conglomerate: shared services hub in India',
    blurb: '460 FTE of finance, HR, procurement, IT operations, customer service and development. Pune, hybrid model.',
    make: () => {
      const i = defaultInputs();
      i.name = 'Gulf conglomerate shared services in India';
      i.origin = 4; i.dest = 1; i.model = 6;
      i.picks[0] = { c1: 3, c2: 0, share: 0 };
      set(i, { fa: 150, hr: 40, pr: 50, ito: 80, cs: 100, app: 40 });
      return i;
    },
  },
  {
    id: 'saas-eng', name: 'US software company: engineering and AI centre',
    blurb: '410 FTE of engineering, application development, data and AI, and cyber. Bengaluru, captive.',
    make: () => {
      const i = defaultInputs();
      i.name = 'US software company engineering GCC';
      i.origin = 1; i.dest = 1; i.model = 1;
      i.picks[0] = { c1: 1, c2: 0, share: 0 };
      set(i, { app: 150, eng: 150, dat: 80, cyb: 30 });
      i.funcs.forEach((f) => { f.ramp = [0.25, 0.55, 0.8, 1, 1, 1, 1, 1, 1, 1]; });
      return i;
    },
  },
  {
    id: 'relocate', name: 'Relocation: an existing India centre moves a unit to the UAE',
    blurb: '200 FTE of finance, IT operations and development move from India to Dubai free zone. Assisted build-out.',
    make: () => {
      const i = defaultInputs();
      i.name = 'India to UAE relocation';
      i.origin = 5; i.dest = 2; i.model = 3;
      i.picks[1] = { c1: 2, c2: 0, share: 0 };
      set(i, { fa: 80, ito: 60, app: 60 });
      return i;
    },
  },
  {
    id: 'insurer-fa', name: 'UK insurer: finance operations in India (regulated)',
    blurb: '300 FTE of finance, HR and IT operations plus data and cyber. Regulated industry. Shows the compliance screen leaving out managed service, BOT and virtual GCC.',
    make: () => {
      const i = defaultInputs();
      i.name = 'UK insurer finance operations in India';
      i.origin = 2; i.dest = 1; i.model = 5;
      i.picks[0] = { c1: 2, c2: 0, share: 0 };
      i.g.regulated = 1;
      set(i, { fa: 170, hr: 30, ito: 60, dat: 25, cyb: 15 });
      return i;
    },
  },
];
