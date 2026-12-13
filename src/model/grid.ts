// A tiny spreadsheet: the model is written once as Excel formulas. The app evaluates those same
// formulas here, and the Excel export writes them out unchanged. One source of truth.

export type V = number | string | null;
export interface Cell { v?: V; f?: string; fmt?: string; st?: string }

export class Sheet {
  cells = new Map<string, Cell>();
  constructor(public name: string) {}
  set(a: string, c: Cell): void { this.cells.set(a, c); }
}
export type Book = Record<string, Sheet>;

export const colL = (n: number): string => {
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
};
export const colN = (s: string): number => s.split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0);
export const splitA = (a: string): { c: number; r: number } => {
  const m = /^([A-Z]+)(\d+)$/.exec(a)!;
  return { c: colN(m[1]), r: parseInt(m[2], 10) };
};

type Fn = (...a: unknown[]) => unknown;
const flat = (x: unknown): unknown[] => (Array.isArray(x) ? (x as unknown[]).flatMap(flat) : [x]);
const nums = (args: unknown[]): number[] => args.flatMap(flat).filter((v) => typeof v === 'number' && !Number.isNaN(v)) as number[];
const num = (v: unknown): number => (typeof v === 'number' ? v : v == null || v === '' ? 0 : Number(v) || 0);

function irr(vals: number[]): number {
  const f = (r: number) => vals.reduce((s, v, i) => s + v / Math.pow(1 + r, i), 0);
  let lo = -0.99, hi = 10;
  if (f(lo) * f(hi) > 0) return NaN;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

export const FX: Record<string, Fn> = {
  SUM: (...a) => nums(a).reduce((s, v) => s + v, 0),
  MAX: (...a) => { const n = nums(a); return n.length ? Math.max(...n) : 0; },
  MIN: (...a) => { const n = nums(a); return n.length ? Math.min(...n) : 0; },
  AVERAGE: (...a) => { const n = nums(a); return n.length ? n.reduce((s, v) => s + v, 0) / n.length : 0; },
  ABS: (a) => Math.abs(num(a)),
  ROUND: (a, d) => { const k = Math.pow(10, num(d)); return Math.round(num(a) * k) / k; },
  IF: (c, a, b) => (c ? a : b === undefined ? 0 : b),
  AND: (...a) => flat(a).every(Boolean),
  OR: (...a) => flat(a).some(Boolean),
  INDEX: (rng, i, j) => {
    const g = rng as unknown[][];
    const r = num(i), c = j === undefined ? 0 : num(j);
    if (!Array.isArray(g)) return 0;
    if (c === 0) {
      if (g.length === 1) return g[0][r - 1] ?? 0; // row vector
      return g[r - 1]?.[0] ?? 0; // column vector
    }
    return g[r - 1]?.[c - 1] ?? 0;
  },
  MATCH: (v, rng) => flat(rng).findIndex((x) => x === v) + 1,
  SUMPRODUCT: (a, b) => {
    const x = flat(a), y = flat(b);
    return x.reduce<number>((s, v, i) => s + num(v) * num(y[i]), 0);
  },
  IRR: (rng) => irr(flat(rng).map(num)),
};

interface Ctx { C: (sh: string, a: string) => V; R: (sh: string, a: string, b: string) => V[][] }
const compiled = new Map<string, (ctx: Ctx) => unknown>();

function compile(sheet: string, f: string): (ctx: Ctx) => unknown {
  const key = sheet + '|' + f;
  const hit = compiled.get(key);
  if (hit) return hit;
  const toks: string[] = [];
  const hold = (s: string): string => { toks.push(s); return `\u0001${toks.length - 1}\u0002`; };
  let js = f;
  js = js.replace(/(?:([A-Za-z_]\w*)!)?\$?([A-Z]{1,2})\$?(\d+):\$?([A-Z]{1,2})\$?(\d+)/g,
    (_m, sh, c1, r1, c2, r2) => hold(`R("${sh || sheet}","${c1}${r1}","${c2}${r2}")`));
  js = js.replace(/(?<![A-Za-z0-9_.\u0001])(?:([A-Za-z_]\w*)!)?\$?([A-Z]{1,2})\$?(\d+)(?![\w(\u0002])/g,
    (_m, sh, c, r) => hold(`C("${sh || sheet}","${c}${r}")`));
  js = js.replace(/\b([A-Z]+)\(/g, 'FX.$1(');
  js = js.replace(/\^/g, '**').replace(/<>/g, '!=').replace(/(?<![<>!=])=(?!=)/g, '==');
  js = js.replace(/\u0001(\d+)\u0002/g, (_m, i) => toks[Number(i)]);
  const fn = new Function('C', 'R', 'FX', `return (${js});`) as (c: unknown, r: unknown, fx: unknown) => unknown;
  const out = (ctx: Ctx) => fn(ctx.C, ctx.R, FX);
  compiled.set(key, out);
  return out;
}

export class Evaluator {
  private memo = new Map<string, V>();
  private busy = new Set<string>();
  private ctx: Ctx;
  constructor(public book: Book) {
    this.ctx = {
      C: (sh, a) => this.get(sh, a),
      R: (sh, a, b) => {
        const A = splitA(a), B = splitA(b);
        const out: V[][] = [];
        for (let r = A.r; r <= B.r; r++) {
          const row: V[] = [];
          for (let c = A.c; c <= B.c; c++) row.push(this.get(sh, colL(c) + r));
          out.push(row);
        }
        return out;
      },
    };
  }
  get(sh: string, a: string): V {
    const key = sh + '!' + a;
    if (this.memo.has(key)) return this.memo.get(key)!;
    const cell = this.book[sh]?.cells.get(a);
    if (!cell) return 0;
    if (cell.f == null) return cell.v ?? 0;
    if (this.busy.has(key)) throw new Error('Circular reference at ' + key);
    this.busy.add(key);
    let v: unknown;
    try { v = compile(sh, cell.f)(this.ctx); } finally { this.busy.delete(key); }
    let out: V;
    if (typeof v === 'number') out = Number.isFinite(v) ? v : 0;
    else if (typeof v === 'boolean') out = v ? 1 : 0;
    else out = (v as V) ?? 0;
    this.memo.set(key, out);
    return out;
  }
  num(sh: string, a: string): number {
    const v = this.get(sh, a);
    return typeof v === 'number' ? v : 0;
  }
}
