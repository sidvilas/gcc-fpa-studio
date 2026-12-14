import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { assess, defaultAnswers, usd, type Answers, type Level, type Test } from '../assess/engine';
import { SOURCES, srcOf } from '../assess/sources';
import { BENCH } from '../assess/data';
import type { Inputs } from '../model/types';
import { Card, Kpi, Seg, Table, Tabs } from './ui';

const LVL: Record<Level, { label: string; cls: string }> = {
  pass: { label: 'Pass', cls: 'bg-emerald-100 text-emerald-800' },
  watch: { label: 'Watch', cls: 'bg-amber-100 text-amber-800' },
  fail: { label: 'Fail', cls: 'bg-red-100 text-red-700' },
};
const Chip: React.FC<{ level: Level }> = ({ level }) => <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${LVL[level].cls}`}>{LVL[level].label}</span>;

const Src: React.FC<{ ids?: string[] }> = ({ ids }) => (
  ids && ids.length ? (
    <span className="ml-1 inline-flex flex-wrap gap-1 align-middle">
      {ids.map((id) => { const s = srcOf(id); return s ? <a key={id} href={s.url} target="_blank" rel="noreferrer" title={`${s.publisher}: ${s.title}`} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-gold-500/30">{id}</a> : null; })}
    </span>
  ) : null
);

const Q: React.FC<{ q: string; children: React.ReactNode }> = ({ q, children }) => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm"><div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">The question</div><div className="font-semibold text-navy-900">{q}</div><div className="mt-1 text-slate-700">{children}</div></div>
);

const TestRow: React.FC<{ t: Test }> = ({ t }) => (
  <div className="flex gap-3 border-b border-slate-100 py-2 text-sm last:border-0">
    <div className="w-16 shrink-0 pt-0.5"><Chip level={t.level} /></div>
    <div><div className="font-semibold text-navy-900">{t.question}</div><div className="text-slate-700">{t.answer}</div><div className="text-xs text-slate-500">{t.why}<Src ids={t.src} /></div></div>
  </div>
);

const Num: React.FC<{ label: string; v: number; set: (n: number) => void; min?: number; max?: number; suffix?: string }> = ({ label, v, set, min = 0, max = 100, suffix }) => (
  <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">{label}
    <span className="flex items-center gap-1"><input type="number" min={min} max={max} value={v} onChange={(e) => set(Math.max(min, Math.min(max, Number(e.target.value) || 0)))} className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-right text-sm font-normal text-slate-800" />{suffix}</span></label>
);
const Yes: React.FC<{ label: string; v: boolean; set: (b: boolean) => void }> = ({ label, v, set }) => (
  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">{label}<Seg small options={[{ id: 'y', label: 'Yes' }, { id: 'n', label: 'No' }]} value={v ? 'y' : 'n'} onChange={((x: string) => set(x === 'y')) as never} /></div>
);

const Gantt: React.FC<{ rows: { name: string; start: number; end: number; detail: string; src?: string[] }[] }> = ({ rows }) => {
  const max = Math.max(...rows.map((r) => r.end), 12);
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.name} className="text-xs">
          <div className="flex justify-between"><span className="font-semibold text-navy-900">{r.name}</span><span className="text-slate-500">month {r.start.toFixed(0)} to {r.end.toFixed(0)}</span></div>
          <div className="relative mt-1 h-3 rounded bg-slate-100"><div className="absolute h-3 rounded bg-navy-900" style={{ left: `${(r.start / max) * 100}%`, width: `${Math.max(2, ((r.end - r.start) / max) * 100)}%` }} /></div>
          <div className="mt-0.5 text-slate-500">{r.detail}<Src ids={r.src} /></div>
        </div>
      ))}
    </div>
  );
};

export function Assessment({ inputs }: { inputs: Inputs }): JSX.Element {
  const [a, setA] = useState<Answers>(defaultAnswers());
  const [tab, setTab] = useState('strategy');
  const R = useMemo(() => assess(inputs, a), [inputs, a]);
  const up = (p: Partial<Answers>): void => setA({ ...a, ...p });
  const tone = R.verdict === 'go' ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : R.verdict === 'conditions' ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-red-50 border-red-300 text-red-900';
  const city = inputs.cities[(inputs.dest - 1) * 7 + inputs.picks[inputs.dest - 1].c1 - 1].name;

  return (
    <div className="space-y-4">
      <Card title="Setup assessment" sub="Should you set up a GCC, where, in what legal form, with which people, and in what order? Answers use your cost model plus the public research listed under Sources."
        right={<button className="btn-primary !py-1.5 print:hidden" onClick={() => window.print()}><Printer size={16} /> Print or save as PDF</button>}>
        <div className="grid gap-x-8 gap-y-2 md:grid-cols-2 print:hidden">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">What is the centre for?
            <Seg small options={[{ id: 'cost', label: 'Cost' }, { id: 'capability', label: 'Capability' }, { id: 'innovation', label: 'Innovation' }]} value={a.mandate} onChange={((v: Answers['mandate']) => up({ mandate: v })) as never} /></div>
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">Valuable IP created in the centre
            <Seg small options={[{ id: 1, label: 'Little' }, { id: 2, label: 'Some' }, { id: 3, label: 'A lot' }]} value={a.ip} onChange={((v: 1 | 2 | 3) => up({ ip: v })) as never} /></div>
          <Yes label="Staff need parent or local employee stock plans" v={a.esop} set={(b) => up({ esop: b })} />
          <Yes label="You want to test India before committing to an entity" v={a.testMarket} set={(b) => up({ testMarket: b })} />
          <Yes label="A site head can be appointed from inside the company" v={a.leadershipInHouse} set={(b) => up({ leadershipInHouse: b })} />
          <Num label="Months available until first hires start" v={a.goLiveMonths} set={(n) => up({ goLiveMonths: n })} min={1} max={36} suffix="months" />
          <div className="md:col-span-2 mt-1 text-xs font-semibold text-slate-500">City weights (any scale, they are normalised)</div>
          <div className="grid gap-2 md:col-span-2 md:grid-cols-3">
            <Num label="Talent" v={a.wTalent} set={(n) => up({ wTalent: n })} /><Num label="Cost" v={a.wCost} set={(n) => up({ wCost: n })} /><Num label="Attrition" v={a.wAttr} set={(n) => up({ wAttr: n })} />
            <Num label="Rent" v={a.wRent} set={(n) => up({ wRent: n })} /><Num label="Incentives" v={a.wInc} set={(n) => up({ wInc: n })} /><Num label="Function fit" v={a.wFit} set={(n) => up({ wFit: n })} />
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-500 print:hidden">Scope, city, operating model and scenario come from the cost model above ({Math.round(R.strategy.fteSteady)} people, {city}, {inputs.models[inputs.model - 1].name}).</p>
      </Card>

      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="text-xs font-bold uppercase tracking-wide opacity-70">Verdict</div>
        <div className="text-xl font-extrabold">{R.headline}</div>
        <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">{R.summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
      </div>

      <Card title="Every test, in one place" sub="Each test is a fixed rule applied to your inputs. The reason and the source are shown beside it."><div>{R.tests.map((t) => <TestRow key={t.id} t={t} />)}</div></Card>

      <Tabs tabs={[{ id: 'strategy', label: '1 Strategy and business case' }, { id: 'entity', label: '2 Entity and regulatory' }, { id: 'loc', label: '3 Location and workspace' }, { id: 'talent', label: '4 Talent and leadership' }, { id: 'op', label: '5 Operating model and roadmap' }, { id: 'risk', label: '6 Risks and next steps' }, { id: 'src', label: 'Sources' }]} value={tab} onChange={setTab} />

      {tab === 'strategy' && (
        <div className="space-y-3">
          <Q q="Should we set up a GCC at all, and does the business case hold?">Your case: {Math.round(R.strategy.fteSteady)} people at steady state, {usd(R.strategy.npv5)} NPV over five years, payback {R.strategy.payback >= 99 ? 'beyond year 10' : R.strategy.payback.toFixed(1) + ' years'}.</Q>
          <div className="grid gap-3 md:grid-cols-4">
            <Kpi label="NPV, five years" value={usd(R.strategy.npv5)} tone={R.strategy.npv5 > 0 ? 'good' : 'bad'} sub="Base scenario" />
            <Kpi label="Bear case NPV" value={usd(R.strategy.bearNpv)} tone={R.strategy.bearNpv > 0 ? 'good' : 'bad'} sub="Wages, attrition, delay against you" />
            <Kpi label="Bull case NPV" value={usd(R.strategy.bullNpv)} />
            <Kpi label="Run-rate saving, year 5" value={(R.strategy.y5pct * 100).toFixed(0) + '%'} sub="Against onshore" />
          </div>
          <Card title="What the evidence says"><ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{R.strategy.comment.map((c, i) => <li key={i}>{c}</li>)}
            <li>{BENCH.mpe.note}<Src ids={BENCH.mpe.src} /> <span className="text-xs text-slate-500">(a provider's own research, directional only)</span></li>
            <li>{BENCH.assisted.note}<Src ids={BENCH.assisted.src} /></li></ul></Card>
        </div>
      )}

      {tab === 'entity' && (
        <div className="space-y-3">
          <Q q="Should we set up a legal entity, and which kind?">Recommended: <b>{R.entity.pick.name}</b>. {R.entity.reasons.join(' ')}</Q>
          <Card title="Options compared" sub="Scores add up the answers above. They show why one option leads; they are not legal advice.">
            <div className="grid gap-3 md:grid-cols-2">{R.entity.options.map((o, i) => (
              <div key={o.id} className={`rounded-lg border p-3 text-sm ${i === 0 ? 'border-gold-500 bg-gold-500/10' : 'border-slate-200'}`}>
                <div className="flex justify-between gap-2 font-bold text-navy-900"><span>{o.name}</span><span className="text-xs text-slate-500">score {o.score}</span></div>
                <div className="mt-1 text-xs font-semibold text-emerald-700">For</div><ul className="list-disc pl-5 text-slate-700">{o.pros.map((p) => <li key={p}>{p}</li>)}</ul>
                <div className="mt-1 text-xs font-semibold text-red-700">Against</div><ul className="list-disc pl-5 text-slate-700">{o.cons.map((p) => <li key={p}>{p}</li>)}</ul>
                <div className="mt-1 text-xs text-slate-500">Timeline: {o.timeline}</div>
              </div>))}</div>
            <p className="mt-2 text-xs text-slate-500">Basis: wholly owned subsidiary is the most common GCC route; a branch needs RBI approval and is rarely used; LLPs are lighter but unsuitable for stock plans and complex intercompany billing.<Src ids={['S10', 'S11', 'S13']} /></p>
          </Card>
          <Card title="Transfer pricing: what the parent pays the centre" sub="India only"><p className="text-sm text-slate-700">{R.entity.tp.comment}<Src ids={BENCH.tp.src} /></p>
            {R.entity.tp.applicable && <div className="mt-2 grid gap-3 md:grid-cols-4"><Kpi label="Year 5 operating cost" value={`Rs ${Math.round(R.entity.tp.costCrore).toLocaleString('en-IN')} cr`} /><Kpi label="Billing at 15.5%" value={`Rs ${Math.round(R.entity.tp.billingCrore).toLocaleString('en-IN')} cr`} /><Kpi label="Safe harbour limit" value="Rs 2,000 cr" /><Kpi label="Headroom" value={`Rs ${Math.round(R.entity.tp.headroomCrore).toLocaleString('en-IN')} cr`} tone={R.entity.tp.eligible ? 'good' : 'bad'} /></div>}
            <p className="mt-2 text-xs text-slate-500">{BENCH.tp.note}</p></Card>
          <Card title="Set-up steps and compliance checklist"><ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">{R.entity.steps.map((s) => <li key={s.step}><b>{s.step}.</b> {s.detail}<Src ids={s.src} /></li>)}</ol>
            <p className="mt-2 text-xs text-slate-500">{BENCH.labour.note}<Src ids={BENCH.labour.src} /></p></Card>
        </div>
      )}

      {tab === 'loc' && (
        <div className="space-y-3">
          <Q q="Where should the centre sit?">Highest score on your weights: <b>{R.location.pick.name}</b>. {R.location.pick.why} You modelled {city}.</Q>
          <Card title="City scorecard" sub={R.location.note}>
            <Table head={['City', 'Score', ...R.location.criteria, 'Cost per FTE, yr 5', 'NPV, 5 yrs']} dense
              rows={R.location.rows.map((c) => [c.name, <b key="t">{c.total.toFixed(0)}</b>, ...R.location.criteria.map((k) => (c.parts[k] ?? 0).toFixed(0)), usd(c.cpf), usd(c.npv5)])} />
          </Card>
          <Card title="Why each city scores as it does">
            <div className="space-y-2 text-sm text-slate-700">{R.location.rows.map((c) => (
              <div key={c.name} className="border-b border-slate-100 pb-2 last:border-0"><b className="text-navy-900">{c.name}.</b> {c.note} {c.units ? `${c.units.toLocaleString('en-IN')} GCC units. ` : ''}{c.talentShare ? `${(c.talentShare * 100).toFixed(0)}% of India's installed GCC talent. ` : ''}<span className="text-xs text-slate-500">Incentives: {c.incentive}</span><Src ids={c.src} /></div>))}</div>
            <p className="mt-2 text-xs text-slate-500">Rents used in the cost model run about Rs 72 to 125 per sq ft per month for Grade A space in 2025 and 2026 (Knight Frank, Business Standard). GCCs took 42.9% of India's gross office leasing in the first nine months of 2026.<Src ids={['S14', 'S15', 'S16']} /> State incentives change often: confirm terms with the state agency before relying on them.</p>
          </Card>
        </div>
      )}

      {tab === 'talent' && (
        <div className="space-y-3">
          <Q q="What talent do we need, can we hire it in time, and who leads it?"><Chip level={R.talent.level} /> {R.talent.comment[1]}</Q>
          <Card title="Hiring plan and the pace it needs" sub="Net adds from your ramp, plus replacement hires at the modelled attrition rate. Reference pace is taken from how fast new centres have reached 100 people (assumption, edit the ramp to test).">
            <Table head={['Year', 'Opening', 'Closing', 'Net adds', 'Replacement', 'Total hires', 'Per month', 'Vs reference pace', 'Test']} dense
              rows={R.talent.plan.map((p) => [`Year ${p.year}`, Math.round(p.open), Math.round(p.close), Math.round(p.net), Math.round(p.replace), <b key="h">{Math.round(p.hires)}</b>, p.perMonth.toFixed(1), p.ratio.toFixed(1) + 'x', <Chip key="l" level={p.level} />])} />
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{R.talent.comment.map((c, i) => <li key={i}>{c}</li>)}</ul>
            <p className="mt-1 text-xs text-slate-500">{BENCH.hiring.note}<Src ids={BENCH.hiring.src} /> {BENCH.talent.note}<Src ids={BENCH.talent.src} /></p>
          </Card>
          {R.talent.scarce.length > 0 && <Card title="Scarce skills: extra pay you may need to budget" sub="Exposure if AI, data and platform roles price 30 to 40 percent above normal. Engineering is counted at half, as only part of it is platform or AI work (assumption).">
            <Table head={['Function', 'People at steady state', 'Extra pay per year, low', 'Extra pay per year, high']} rows={R.talent.scarce.map((s) => [s.fn, Math.round(s.fte5), usd(s.premiumLo), usd(s.premiumHi)])} /></Card>}
          <Card title="Leadership hiring plan" sub={`Site leadership is budgeted at about ${usd(R.talent.leadershipBudget)} a year in the cost model.`}>
            <Table head={['Role', 'When', 'How many', 'Why']} align={['l', 'l', 'r', 'l']} dense rows={R.talent.leaders.map((l) => [l.role, l.when, l.count, l.why])} />
            <p className="mt-2 text-xs text-slate-500">{BENCH.leadership.note}<Src ids={BENCH.leadership.src} /> Common sources: product-company vice presidents and directors, and Big Four directors with GCC advisory experience.<Src ids={['S27']} /></p></Card>
        </div>
      )}

      {tab === 'op' && (
        <div className="space-y-3">
          <Q q="Which operating model, and in what order do we do things?">Highest-scoring model that passes the compliance screen: <b>{R.op.pick}</b>. You modelled {inputs.models[inputs.model - 1].name}.</Q>
          <Card title="Operating models compared (same destination)"><Table head={['Model', 'Weighted score (of 5)', 'NPV, 5 yrs', 'Compliance screen']} dense rows={R.op.rows.map((m) => [m.name, m.score.toFixed(2), usd(m.npv5), m.status])} /></Card>
          <Card title="Guidance from the evidence"><ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{R.op.guidance.map((g, i) => <li key={i}>{g}</li>)}</ul></Card>
          <Card title="Transition roadmap" sub="Month numbers count from board approval. Hiring start and dual-running months come from the selected operating model; phase lengths follow published set-up ranges."><Gantt rows={R.roadmap} /></Card>
        </div>
      )}

      {tab === 'risk' && (
        <div className="space-y-3">
          <Card title="Risks, why they matter and what to do"><div className="space-y-2 text-sm">{R.risks.map((k, i) => (
            <div key={i} className="border-b border-slate-100 pb-2 last:border-0"><div className="font-semibold text-navy-900">{k.risk}</div><div className="text-slate-700">{k.why}<Src ids={k.src} /></div><div className="text-slate-600"><b>Do:</b> {k.action}</div></div>))}</div></Card>
          <Card title="Next steps"><ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">{R.next.map((n, i) => <li key={i}>{n}</li>)}</ol></Card>
        </div>
      )}

      {tab === 'src' && (
        <Card title="Sources" sub="Primary = government, regulator, law or advisory firm, or a named research body. Secondary = trade press. Vendor = a provider's own page, treated as a claim, not a measurement. Figures were read in December 2026.">
          <Table head={['Id', 'Publisher', 'Title', 'Type']} align={['l', 'l', 'l', 'l']} dense rows={SOURCES.map((s) => [s.id, s.publisher, <a key={s.id} className="text-navy-900 underline" href={s.url} target="_blank" rel="noreferrer">{s.title}</a>, s.tier])} />
        </Card>
      )}

      <p className="text-xs text-slate-500">This assessment applies fixed rules to your inputs and public research. It does not replace legal, tax or regulatory advice, or a site visit. Where a rule is a judgement rather than a published figure, the text says so.</p>
    </div>
  );
}
