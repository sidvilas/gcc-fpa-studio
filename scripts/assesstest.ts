import { defaultInputs } from '../src/model/library';
import { SAMPLES } from '../src/model/samples';
import { assess, defaultAnswers } from '../src/assess/engine';
import { SOURCES } from '../src/assess/sources';
import { BENCH, CITY_FACTS, ENTITY_STEPS } from '../src/assess/data';

let bad = 0;
const ok = (c: boolean, m: string): void => { if (!c) { bad++; console.log('FAIL', m); } };
const ids = new Set(SOURCES.map((s) => s.id));
ok(ids.size === SOURCES.length, 'source ids unique');
const used: string[] = [];
Object.values(BENCH).forEach((b) => { const s = (b as { src?: string[] }).src; if (s) used.push(...s); });
CITY_FACTS.forEach((c) => used.push(...c.src, ...(c.rentSrc ? [c.rentSrc] : [])));
ENTITY_STEPS.forEach((e) => used.push(...e.src));
used.forEach((u) => ok(ids.has(u), 'unknown source ' + u));
SOURCES.forEach((s) => ok(/^https:\/\//.test(s.url), 'url ' + s.id));

const cases = [{ name: 'default', inp: defaultInputs() }, ...SAMPLES.map((s) => ({ name: s.id, inp: s.make() }))];
for (const c of cases) {
  for (const sc of [1, 2, 3]) {
    const inp = structuredClone(c.inp); inp.scenario = sc;
    const a = assess(inp, defaultAnswers());
    ok(a.tests.length >= 7, c.name + ' tests');
    ok(a.location.rows.length === 7, c.name + ' cities');
    ok(a.location.rows.every((r) => Number.isFinite(r.total) && r.total >= 0 && r.total <= 100), c.name + ' city score range');
    ok(a.talent.plan.every((p) => Number.isFinite(p.hires) && p.hires >= 0), c.name + ' hires finite');
    ok(Math.abs(a.talent.plan[4].close - a.strategy.fteSteady * inp.scenarios[sc - 1].hireAch) < 1e-6 || a.strategy.fteSteady === 0, c.name + ' y5 ≈ steady');
    ok(a.entity.options.length === 4, c.name + ' entity options');
    ok(a.roadmap.every((p) => p.end > p.start), c.name + ' roadmap');
    if (sc === 2) console.log(c.name.padEnd(14), a.verdict.padEnd(10), 'entity:', a.entity.pick.id.padEnd(8), 'city:', a.location.pick.name.slice(0, 12).padEnd(12), 'tests:', a.tests.map((t) => t.id + ':' + t.level[0]).join(' '));
  }
}
// answers move results
const base = defaultInputs();
const a1 = assess(base, { ...defaultAnswers(), esop: true, ip: 3 });
ok(a1.entity.pick.id === 'wos', 'ESOP + high IP picks subsidiary');
const a2 = assess(base, { ...defaultAnswers(), testMarket: true, goLiveMonths: 3, ip: 1 });
ok(a2.entity.pick.id === 'provider', 'test market + short timeline picks provider-hosted');
const small = defaultInputs(); small.funcs.forEach((f) => (f.target = f.id === 'app' ? 30 : 0));
ok(assess(small, defaultAnswers()).tests.find((t) => t.id === 'scale')!.level === 'fail', '30 people fails scale');
const mid = defaultInputs(); mid.funcs.forEach((f) => (f.target = f.id === 'app' ? 100 : 0));
const w = assess(mid, { ...defaultAnswers(), wTalent: 0, wCost: 100, wAttr: 0, wRent: 0, wInc: 0, wFit: 0 });
const cheapest = [...w.location.rows].sort((x, y) => x.cpf - y.cpf)[0].name;
ok(w.location.pick.name === cheapest, 'cost-only weights pick the cheapest city');
const tp = assess(base, defaultAnswers()).entity.tp;
ok(tp.applicable && Math.abs(tp.billingCrore - tp.costCrore * 1.155) < 1e-9, 'safe harbour billing = cost × 1.155');
console.log(bad ? bad + ' FAILURES' : 'assessment checks passed');
process.exit(bad ? 1 : 0);
