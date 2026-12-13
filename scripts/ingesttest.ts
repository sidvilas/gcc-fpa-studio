import { readFileSync, readdirSync } from 'node:fs';
import { readBytes, readPasted } from '../src/ingest/readers';
import { buildPlan } from '../src/ingest/analyse';
import { resolve } from '../src/ingest/resolve';
import { defaultInputs } from '../src/model/library';

const dir = process.argv[2] ?? '/home/claude/fixtures';
const only = process.argv[3];
const base = defaultInputs();
const names = { origins: base.origins.map((o) => o.name), models: base.models.map((m) => m.name), scen: base.scenarios.map((s) => s.name) };
const pdfjs = async () => { const lib: any = await import('pdfjs-dist/legacy/build/pdf.mjs'); return lib; };

for (const f of readdirSync(dir).filter((x) => /\.(xlsx|csv|tsv|txt|pdf|docx|json)$/i.test(x)).sort()) {
  if (only && !f.includes(only)) continue;
  const bytes = new Uint8Array(readFileSync(`${dir}/${f}`));
  console.log('\n=== ' + f);
  const rr = await readBytes(f, bytes, pdfjs);
  const plan = buildPlan(rr.grids, [f], rr.warnings, names);
  const res = resolve(plan, base, f);
  console.log('tables:', plan.tables.map((t) => `${t.title} [fte col ${t.fteCols.join('+')}; rows ${t.rows.length}]`).join(' | ') || '(none)', '| use', plan.useTables.join(','));
  for (const t of plan.useTables.map((i) => plan.tables[i]).filter(Boolean)) for (const r of t.rows) console.log('   ', (r.included ? '✔' : '✘'), r.label.padEnd(30), String(r.fn).padEnd(5), r.conf.toFixed(2), JSON.stringify(Object.values(r.nums)), r.note ?? '');
  console.log('settings:', plan.settings.map((s) => s.label).join('; ') || '-');
  console.log('applied:', res.lines.join(' || '));
  console.log('fte', res.fte, 'dest', res.inputs.dest, 'model', res.inputs.model, 'origin', res.inputs.origin, 'scen', res.inputs.scenario, 'reg', res.inputs.g.regulated);
  for (const w of [...plan.warnings, ...res.warnings]) console.log('  [' + w.level + ']', w.msg);
}
