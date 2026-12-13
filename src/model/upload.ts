import * as XLSX from 'xlsx';
import type { Inputs } from './types';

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
    ['Regulated industry (banking, insurance, healthcare)', inp.g.regulated ? 'Yes' : 'No'],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [{ wch: 36 }, { wch: 40 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'GCC inputs');
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
