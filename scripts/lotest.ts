import ExcelJS from 'exceljs';
import { run } from '../src/model/engine';
import { defaultInputs } from '../src/model/library';
import { splitA } from '../src/model/grid';
(async () => {
  const inp = defaultInputs(); const res = run(inp);
  const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile('/tmp/lo/gcc.xlsx');
  let bad = 0, tot = 0;
  for (const key of ['Drivers', 'Model', 'Summary']) {
    const ws = wb.getWorksheet(key)!;
    res.built.book[key].cells.forEach((c, a) => {
      if (!c.f) return; tot++;
      const { c: cc, r } = splitA(a);
      let v = ws.getCell(r, cc).value as unknown; if (v && typeof v === 'object' && 'formula' in (v as object)) v = (v as {result?: unknown}).result ?? 0;
      const e = res.ev.get(key, a);
      const ok = typeof e === 'number' ? typeof v === 'number' && Math.abs(v - e) <= 1e-6 * Math.max(1, Math.abs(e)) : String(v) === String(e);
      if (!ok) { bad++; if (bad < 12) console.log(key, a, c.f.slice(0, 80), 'excel', v, 'app', e); }
    });
  }
  console.log('formulas', tot, 'mismatch', bad);
})();
