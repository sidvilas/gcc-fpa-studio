import * as XLSX from 'xlsx';
import { FUNC_IDS } from './library';
import { parsePrompt } from './nlp';
import type { Inputs } from './types';

const NAME_RULES: { id: string; re: RegExp }[] = [
  { id: 'cyb', re: /cyber|security/i }, { id: 'dat', re: /data|analytic|\bai\b/i }, { id: 'ito', re: /it op|infrastructure|service desk/i },
  { id: 'hr', re: /\bhr\b|human/i }, { id: 'pr', re: /procure/i }, { id: 'fa', re: /financ|account/i },
  { id: 'cs', re: /customer/i }, { id: 'app', re: /application|app dev|software/i }, { id: 'eng', re: /engineering|r&d/i },
];

export async function readWorkbook(file: File, base: Inputs): Promise<{ inputs: Inputs; notes: string[] }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const inp = structuredClone(base);
  const notes: string[] = [];
  const found: Record<string, number> = {};
  const lines: string[] = [];
  for (const sn of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sn], { header: 1, defval: null });
    for (const row of rows) {
      const cells = (row as unknown[]).filter((c) => c !== null && c !== '');
      if (cells.length < 2) continue;
      const label = String(cells[0]);
      const nums = cells.slice(1).filter((c) => typeof c === 'number') as number[];
      const rule = NAME_RULES.find((r) => r.re.test(label));
      if (rule && nums.length && nums[0] >= 1 && !(rule.id in found)) { found[rule.id] = Math.round(nums[0]); continue; }
      const key = label.toLowerCase();
      const val = String(cells[1]);
      if (/destination|country|location|city/.test(key)) lines.push(val);
      else if (/origin|parent|from|today/.test(key)) lines.push('from ' + val);
      else if (/model/.test(key)) lines.push(val);
      else if (/scenario/.test(key)) lines.push(val);
      else if (/discount/.test(key) && nums.length) lines.push(`discount rate of ${nums[0] <= 1 ? nums[0] * 100 : nums[0]}%`);
    }
  }
  if (Object.keys(found).length) {
    FUNC_IDS.forEach((id, i) => (inp.funcs[i].target = found[id] ?? 0));
    notes.push('Headcount read from the file: ' + inp.funcs.filter((f) => f.target > 0).map((f) => `${f.name} ${f.target}`).join(', '));
  }
  if (lines.length) {
    const r = parsePrompt(lines.join(' . '), inp);
    Object.assign(inp, { ...r.inputs, funcs: Object.keys(found).length ? inp.funcs : r.inputs.funcs });
    notes.push(...r.notes);
  }
  if (!notes.length) notes.push('Nothing recognised. Use the template: one row per function with the target headcount in the next column.');
  inp.name = file.name.replace(/\.[^.]+$/, '');
  return { inputs: inp, notes };
}

export function templateBlob(inp: Inputs): Blob {
  const aoa: (string | number)[][] = [
    ['Function', 'Target FTE'],
    ...inp.funcs.map((f) => [f.name, f.target]),
    [],
    ['Setting', 'Value'],
    ['Destination', inp.dest === 1 ? 'India' : 'UAE'],
    ['Where the work sits today', inp.origins[inp.origin - 1].name],
    ['Operating model', inp.models[inp.model - 1].name],
    ['Scenario', inp.scenarios[inp.scenario - 1].name],
    ['City', inp.cities[(inp.dest - 1) * 7 + inp.picks[inp.dest - 1].c1 - 1].name],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [{ wch: 36 }, { wch: 40 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'GCC inputs');
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
