import { defaultInputs } from '../src/model/library';
import { run, compareAll, usdM, payTxt } from '../src/model/engine';

const inp = defaultInputs();
const r = run(inp);
console.log('SUMMARY', Object.fromEntries(Object.entries(r.sc).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 100) / 100 : v])));
const keys = ['fgT', 'agT', 'people', 'bPeople', 'bFac', 'bTech', 'bMgmt', 'bFees', 'bOne', 'bTax', 'gcc', 'onT', 'net', 'cum', 'cpfAll', 'onCpf'];
for (const k of keys) console.log(k.padEnd(8), r.s(k).map((v) => Math.round(v).toLocaleString().padStart(11)).join(''));
console.log(r.fn.map((f) => `${f.name}: ${Math.round(f.allIn)} vs ${Math.round(f.onshore)} (${(f.saving * 100).toFixed(0)}%)`).join('\n'));
const cmp = compareAll(inp);
for (const m of cmp) console.log(m.dest, m.name.padEnd(48), usdM(m.npv5).padStart(9), payTxt(m.payback).padStart(14), m.score.toFixed(2));
