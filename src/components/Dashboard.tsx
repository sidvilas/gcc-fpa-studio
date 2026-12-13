import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from 'recharts';
import { BUCKETS, attrVsDelay, compareCities, insights, leverBars, run, scenarioTable, tornado, wageVsScale, withSel, type Metrics, type RunResult } from '../model/engine';
import { COUNTRY_NOTES, FUNCTION_INFO, KPI_GOVERNANCE, LIMITS, LINE_GROUPS, MODEL_INFO } from '../model/content';
import type { Inputs } from '../model/types';
import { Card, Heat, Kpi, Seg, Table, Tabs, payback, pct, num, useMoney } from './ui';
import { ScheduleGrid } from './ScheduleGrid';
import { ComplianceBanner, CompliancePanel, HealthPanel, StatusChip, StatutoryPanel } from './Checks';

const NAVY = '#0b1f3a', GOLD = '#c9a227', BLUE = '#4f7cac', SLATE = '#94a3b8', GREEN = '#059669', RED = '#dc2626';
const tickM = (v: number): string => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(0) + 'M' : Math.abs(v) >= 1e3 ? (v / 1e3).toFixed(0) + 'K' : String(v));

interface Props {
  inputs: Inputs;
  res: RunResult;
  cmp: Metrics[];
  setInputs: (i: Inputs) => void;
}

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'anatomy', label: 'Cost anatomy' },
  { id: 'functions', label: 'Functions' },
  { id: 'locations', label: 'Locations' },
  { id: 'models', label: 'Operating models' },
  { id: 'dest', label: 'India vs UAE' },
  { id: 'levers', label: 'Optimisation' },
  { id: 'risk', label: 'Scenarios and sensitivity' },
  { id: 'schedule', label: 'Full schedule' },
  { id: 'method', label: 'Method and limits' },
];

export const Dashboard: React.FC<Props> = ({ inputs, res, cmp, setInputs }) => {
  const [tab, setTab] = useState('overview');
  const M = useMoney();
  const ins = useMemo(() => insights(inputs, res, cmp), [inputs, res, cmp]);
  const years = res.years;

  return (
    <div className="space-y-4">
      <ComplianceBanner inputs={inputs} cmp={cmp} setInputs={setInputs} />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'overview' && <HealthPanel inputs={inputs} res={res} />}
      {tab === 'overview' && <Overview {...{ inputs, res, ins }} />}
      {tab === 'anatomy' && <Anatomy res={res} />}
      {tab === 'functions' && <Functions inputs={inputs} res={res} />}
      {tab === 'locations' && <Locations inputs={inputs} />}
      {tab === 'models' && <Models inputs={inputs} cmp={cmp} setInputs={setInputs} />}
      {tab === 'dest' && <DestCompare inputs={inputs} />}
      {tab === 'levers' && <Levers inputs={inputs} res={res} />}
      {tab === 'risk' && <Risk inputs={inputs} />}
      {tab === 'schedule' && <ScheduleGrid res={res} />}
      {tab === 'method' && <Method inputs={inputs} />}
      <p className="text-xs text-slate-400">All figures in {M(1000000, 0).replace(/[0-9.,MK]/g, '').trim() || 'USD'} per the currency selector, years 0 to {years.length - 1}. Indicative planning model. See Method and limits.</p>
    </div>
  );
};

const Overview: React.FC<{ inputs: Inputs; res: RunResult; ins: ReturnType<typeof insights> }> = ({ inputs, res, ins }) => {
  const M = useMoney();
  const sc = res.sc;
  const rows = res.years.map((y) => ({ y: 'Y' + y, base: res.s('base')[y], gcc: res.s('gcc')[y], cum: res.s('cum')[y], fte: res.s('fgT')[y] }));
  const pie = res.anatomy5.filter((a) => a.v > 0);
  const net = Number(sc.net5), good = net > 0;
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-lg font-extrabold text-navy-900">{ins.headline}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{ins.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700"><b className="text-navy-900">Recommendation. </b>{ins.recommendation}</p>
      </Card>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Net saving, Y0 to Y5" value={M(net)} tone={good ? 'good' : 'bad'} sub={`on ${M(Number(sc.base5))} baseline`} />
        <Kpi label="NPV, Y0 to Y5" value={M(Number(sc.npv5))} sub={`NPV to Y10 ${M(Number(sc.npv10))}`} tone={Number(sc.npv5) > 0 ? 'good' : 'bad'} />
        <Kpi label="Payback" value={payback(Number(sc.payback))} sub={`Peak investment ${M(Number(sc.peakInv))}`} />
        <Kpi label="Y5 run-rate saving" value={pct(Number(sc.y5pct))} sub={`${M(Number(sc.y5net))} a year`} tone="good" />
        <Kpi label="Cost per FTE, Y5" value={M(Number(sc.y5cpf), 0)} sub={`onshore ${M(Number(sc.y5on), 0)}`} />
        <Kpi label="FTE at Y5" value={num(Number(sc.fte5))} sub={typeof sc.irr === 'number' ? `IRR ${sc.irr > 5 ? 'above 500%' : pct(sc.irr)}` : 'IRR not meaningful'} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Cost of the centre vs keeping the work where it is" sub="Per year, includes one-time costs">
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="y" fontSize={11} /><YAxis tickFormatter={tickM} fontSize={11} />
              <Tooltip formatter={(v: number) => M(v)} />
              <Legend />
              <Bar dataKey="gcc" name="Centre option" fill={NAVY} />
              <Line dataKey="base" name="Onshore baseline" stroke={GOLD} strokeWidth={3} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Cumulative net saving" sub="Where the line crosses zero is payback">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="y" fontSize={11} /><YAxis tickFormatter={tickM} fontSize={11} />
              <Tooltip formatter={(v: number) => M(v)} />
              <Area dataKey="cum" name="Cumulative net saving" stroke={NAVY} fill="#c7d2e5" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Where the five-year cost goes" sub="Years 0 to 5, seven buckets">
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="55%" height={240}>
              <PieChart><Pie data={pie} dataKey="v" nameKey="label" innerRadius={55} outerRadius={95} paddingAngle={1}>{pie.map((p) => <Cell key={p.k} fill={p.color} />)}</Pie><Tooltip formatter={(v: number) => M(v)} /></PieChart>
            </ResponsiveContainer>
            <ul className="flex-1 space-y-1 text-xs">
              {pie.map((p) => <li key={p.k} className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />{p.label}</span><b>{M(p.v)}</b></li>)}
            </ul>
          </div>
        </Card>
        <Card title="Headcount ramp" sub="FTE in the centre at year end">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="y" fontSize={11} /><YAxis fontSize={11} />
              <Tooltip />
              <Area dataKey="fte" name="FTE" stroke={BLUE} fill="#cfe0ee" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </div>
      <p className="text-xs text-slate-500">{inputs.scenarios[inputs.scenario - 1].name} scenario. Change destination, operating model, city and scenario above, or open Assumptions to edit any number.</p>
    </div>
  );
};

const Anatomy: React.FC<{ res: RunResult }> = ({ res }) => {
  const M = useMoney();
  const rows = res.years.map((y) => ({ y: 'Y' + y, ...Object.fromEntries(BUCKETS.map((b) => [b.k, res.s(b.k)[y]])) }));
  const total5 = res.s('gcc').slice(0, 6).reduce((a, b) => a + b, 0) || 1;
  const sum5 = (k: string): number => res.s(k).slice(0, 6).reduce((a, b) => a + b, 0);
  const agT5 = res.s('agT')[5] || 1;
  const body: (string | React.ReactNode)[][] = [];
  LINE_GROUPS.forEach((g) => {
    const sign = (k: string): number => (k === 'pyrSave' || k === 't2Save' ? -1 : 1);
    const gt = g.items.reduce((a, [k]) => a + sign(k) * sum5(k), 0);
    body.push([<b key={g.title} className="text-navy-900">{g.title}</b>, '', '', '', '', '', <b key="t">{M(gt)}</b>, <b key="p">{pct(gt / total5)}</b>, '']);
    g.items.forEach(([k, label]) => {
      const sg = sign(k);
      body.push([<span key={k} className="pl-4">{label}</span>, ...[1, 2, 3, 4, 5].map((y) => M(sg * res.s(k)[y], 2)), M(sg * sum5(k), 2), pct(sg * sum5(k) / total5, 1), M(sg * res.s(k)[5] / agT5, 0)]);
    });
  });
  body.push(['Total cost of the centre option', ...[1, 2, 3, 4, 5].map((y) => M(res.s('gcc')[y], 2)), M(total5, 2), '100%', M(res.s('gcc')[5] / agT5, 0)]);
  return (
    <div className="space-y-4">
      <Card title="Cost anatomy by year" sub="Seven buckets, years 0 to 10"><ResponsiveContainer width="100%" height={320}>
        <BarChart data={rows}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="y" fontSize={11} /><YAxis tickFormatter={tickM} fontSize={11} /><Tooltip formatter={(v: number) => M(v)} /><Legend />
          {BUCKETS.map((b) => <Bar key={b.k} dataKey={b.k} name={b.label} stackId="a" fill={b.color} />)}
        </BarChart></ResponsiveContainer></Card>
      <Card title="Every cost line" sub="Years 1 to 5, five-year total (Y0 to Y5), share of total, and cost per FTE in Y5">
        <Table dense head={['Line', 'Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y0 to Y5', 'Share', 'Per FTE Y5']} rows={body} boldLast />
      </Card>
    </div>
  );
};

const Functions: React.FC<{ inputs: Inputs; res: RunResult }> = ({ inputs, res }) => {
  const M = useMoney();
  const act = res.fn.map((f, i) => ({ ...f, id: inputs.funcs[i].id })).filter((f) => f.fte > 0);
  const data = act.map((f) => ({ name: f.name.length > 22 ? f.name.slice(0, 20) + '…' : f.name, centre: f.allIn, onshore: f.onshore }));
  return (
    <div className="space-y-4">
      <Card title="Cost per role delivered, Y5" sub="Centre cost includes facilities, technology, management and the centre-to-onshore FTE ratio">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} layout="vertical" margin={{ left: 40 }}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis type="number" tickFormatter={tickM} fontSize={11} /><YAxis type="category" dataKey="name" width={150} fontSize={11} /><Tooltip formatter={(v: number) => M(v, 0)} /><Legend />
            <Bar dataKey="onshore" name="Onshore" fill={SLATE} /><Bar dataKey="centre" name="Centre" fill={NAVY} /></BarChart>
        </ResponsiveContainer>
      </Card>
      <Card title="Function buckets" sub="What moves, why it moves and what to watch">
        <Table head={['Function', 'FTE Y5', 'Centre cost per role', 'Onshore cost per role', 'Saving']} rows={act.map((f) => [f.name, num(f.fte), M(f.allIn, 0), M(f.onshore, 0), pct(f.saving)])} />
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {act.map((f) => { const i = FUNCTION_INFO[f.id]; return (
            <div key={f.id} className="rounded-lg border border-slate-200 p-3 text-sm">
              <div className="font-bold text-navy-900">{f.name}</div>
              <p className="mt-1 text-slate-700"><b>What moves.</b> {i.moves}</p>
              <p className="mt-1 text-slate-700"><b>Why.</b> {i.why}</p>
              <p className="mt-1 text-slate-700"><b>Watch.</b> {i.watch}</p>
            </div>); })}
        </div>
      </Card>
    </div>
  );
};

const Locations: React.FC<{ inputs: Inputs }> = ({ inputs }) => {
  const M = useMoney();
  const [d, setD] = useState(inputs.dest);
  const rows = useMemo(() => compareCities(inputs, d), [inputs, d]);
  return (
    <div className="space-y-4">
      <Card title="City and zone comparison" sub="Same headcount, model and scenario; only the location changes" right={<Seg options={[{ id: 1, label: 'India' }, { id: 2, label: 'UAE' }]} value={d} onChange={(v) => setD(v as number)} small />}>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={rows.map((r) => ({ name: r.name.split(' (')[0], npv: r.npv5 }))}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="name" fontSize={10} interval={0} angle={-15} height={50} /><YAxis tickFormatter={tickM} fontSize={11} /><Tooltip formatter={(v: number) => M(v)} />
            <Bar dataKey="npv" name="NPV Y0 to Y5" fill={NAVY} /></BarChart>
        </ResponsiveContainer>
        <Table head={['Location', 'NPV Y0-Y5', 'Cost per FTE Y5', 'Saving Y5', 'Rent per sq ft', 'Tax on centre profit', 'Talent (1-10)']} rows={rows.map((r) => [r.name, M(r.npv5), M(r.cpf, 0), pct(r.y5pct), '$' + r.rent.toFixed(0), pct(r.tax, 1), r.talent])} />
      </Card>
      <Notes keys={[d === 1 ? 'IN' : 'AE']} />
    </div>
  );
};

const Notes: React.FC<{ keys: string[] }> = ({ keys }) => (
  <div className="grid gap-4 md:grid-cols-2">
    {keys.map((k) => (
      <Card key={k} title={`${COUNTRY_NOTES[k].title}: tax, labour and talent notes`} sub="Indicative. Confirm with local advisers before deciding.">
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{COUNTRY_NOTES[k].points.map((p, i) => <li key={i}>{p}</li>)}</ul>
      </Card>
    ))}
  </div>
);

const Models: React.FC<{ inputs: Inputs; cmp: Metrics[]; setInputs: (i: Inputs) => void }> = ({ inputs, cmp, setInputs }) => {
  const M = useMoney();
  const data = inputs.models.map((m, i) => ({ name: m.name.split(' (')[0], india: cmp.find((c) => c.dest === 1 && c.model === i + 1)!.npv5, uae: cmp.find((c) => c.dest === 2 && c.model === i + 1)!.npv5 }));
  const W = inputs.weights;
  const wk: (keyof typeof W)[] = ['cost', 'speed', 'control', 'risk'];
  const wl: Record<string, string> = { cost: 'Cost (NPV)', speed: 'Speed', control: 'Control', risk: 'Low risk' };
  return (
    <div className="space-y-4">
      <CompliancePanel inputs={inputs} setInputs={setInputs} />
      <Card title="Five-year NPV by operating model" sub="Same scope, scenario and onshore baseline. India and UAE side by side.">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="name" fontSize={10} interval={0} angle={-12} height={50} /><YAxis tickFormatter={tickM} fontSize={11} /><Tooltip formatter={(v: number) => M(v)} /><Legend />
            <Bar dataKey="india" name="India" fill={NAVY} /><Bar dataKey="uae" name="UAE" fill={GOLD} /></BarChart>
        </ResponsiveContainer>
      </Card>
      <Card title="Scorecard" sub="Weighted score out of 5. The cost score ranks models within each destination (best = 5, worst = 1).">
        <div className="mb-3 flex flex-wrap items-center gap-4 text-xs">
          {wk.map((k) => (
            <label key={k} className="flex items-center gap-2">{wl[k]} <b>{pct(W[k] / (W.cost + W.speed + W.control + W.risk || 1))}</b>
              <input type="range" min={0} max={1} step={0.05} value={W[k]} onChange={(e) => setInputs({ ...inputs, weights: { ...W, [k]: parseFloat(e.target.value) } })} />
            </label>
          ))}
        </div>
        {[1, 2].map((d) => (
          <div key={d} className="mb-4">
            <div className="mb-1 text-sm font-bold text-navy-900">{inputs.dests[d - 1].name}</div>
            <Table head={['Operating model', 'Compliance', 'NPV Y0-Y5', 'NPV Y0-Y10', 'Payback', 'Peak investment', 'Control', 'Speed', 'Low risk', 'Score']}
              rows={cmp.filter((c) => c.dest === d).sort((a, b) => Number(a.blocked) - Number(b.blocked) || b.score - a.score).map((c) => { const m = inputs.models[c.model - 1]; return [c.name, <StatusChip key="c" status={c.status} />, M(c.npv5), M(c.npv10), payback(c.payback), M(c.peakInv), m.control, m.speed, m.risk, <b key="s">{c.score.toFixed(2)}</b>]; })} />
          </div>
        ))}
      </Card>
      <Card title="The seven models in plain words">
        <div className="grid gap-3 md:grid-cols-2">
          {inputs.models.map((m, i) => (
            <div key={i} className="rounded-lg border border-slate-200 p-3 text-sm">
              <div className="font-bold text-navy-900">{m.name}</div>
              <p className="mt-1 text-slate-700"><b>What it is.</b> {MODEL_INFO[i].what}</p>
              <p className="mt-1 text-slate-700"><b>Fits.</b> {MODEL_INFO[i].fits}</p>
              <p className="mt-1 text-slate-700"><b>Watch.</b> {MODEL_INFO[i].watch}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

const DestCompare: React.FC<{ inputs: Inputs }> = ({ inputs }) => {
  const M = useMoney();
  const [a, b] = useMemo(() => [run(withSel(inputs, 1, inputs.model)), run(withSel(inputs, 2, inputs.model))], [inputs]);
  const row = (label: string, f: (r: RunResult) => string): string[] => [label, f(a), f(b)];
  const share = (r: RunResult, k: string): string => { const t = r.anatomy5.reduce((x, y) => x + (y.k === 'bTax' ? 0 : y.v), 0) || 1; return pct((r.anatomy5.find((x) => x.k === k)?.v ?? 0) / t); };
  const chart = BUCKETS.filter((x) => x.k !== 'bTax').map((x) => ({ name: x.label.replace('Provider and transfer fees', 'Provider fees').replace('One-time setup and transition', 'One-time'), india: a.anatomy5.find((z) => z.k === x.k)!.v, uae: b.anatomy5.find((z) => z.k === x.k)!.v }));
  return (
    <div className="space-y-4">
      <Card title={`India vs UAE: ${inputs.models[inputs.model - 1].name}`} sub="Same headcount, scope, onshore baseline and scenario. Each destination uses its own primary city from the Assumptions.">
        <Table head={['Measure', 'India', 'UAE']} rows={[
          row('Primary city', (r) => r.inputs.cities[(r.inputs.dest - 1) * 7 + r.inputs.picks[r.inputs.dest - 1].c1 - 1].name),
          row('Five-year cost of the centre option', (r) => M(Number(r.sc.total5))),
          row('Onshore baseline, five years', (r) => M(Number(r.sc.base5))),
          row('Net saving, Y0 to Y5', (r) => M(Number(r.sc.net5))),
          row('NPV, Y0 to Y5', (r) => M(Number(r.sc.npv5))),
          row('NPV, Y0 to Y10', (r) => M(Number(r.sc.npv10))),
          row('Payback', (r) => payback(Number(r.sc.payback))),
          row('Peak investment', (r) => M(Number(r.sc.peakInv))),
          row('Y5 cost per FTE', (r) => M(Number(r.sc.y5cpf), 0)),
          row('Y5 run-rate saving', (r) => pct(Number(r.sc.y5pct))),
          row('People share of cost', (r) => share(r, 'bPeople')),
          row('Facilities share of cost', (r) => share(r, 'bFac')),
          row('Technology share of cost', (r) => share(r, 'bTech')),
          row('Tax rate on centre profit', (r) => pct(r.inputs.cities[(r.inputs.dest - 1) * 7 + r.inputs.picks[r.inputs.dest - 1].c1 - 1].tax, 1)),
          row('Wage inflation', (r) => pct(r.inputs.dests[r.inputs.dest - 1].wageInfl, 1)),
          row('Attrition', (r) => pct(r.inputs.dests[r.inputs.dest - 1].attr, 1)),
        ]} />
      </Card>
      <Card title="Five-year cost by bucket"><ResponsiveContainer width="100%" height={280}>
        <BarChart data={chart}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="name" fontSize={10} interval={0} /><YAxis tickFormatter={tickM} fontSize={11} /><Tooltip formatter={(v: number) => M(v)} /><Legend />
          <Bar dataKey="india" name="India" fill={NAVY} /><Bar dataKey="uae" name="UAE" fill={GOLD} /></BarChart></ResponsiveContainer></Card>
      <Notes keys={['IN', 'AE']} />
    </div>
  );
};

const Levers: React.FC<{ inputs: Inputs; res: RunResult }> = ({ inputs, res }) => {
  const M = useMoney();
  const bars = leverBars(res);
  const off = useMemo(() => { const c = structuredClone(inputs); c.g.levOn = 0; return run(c); }, [inputs]);
  const lines = ['autoSave', 'pyrSave', 't2Save', 'seatSave', 'vendorSave'];
  const lab = ['Automation and AI', 'Pyramid and span', 'Lower-cost location', 'Seat optimisation', 'Vendor consolidation'];
  const colors = [NAVY, BLUE, GOLD, SLATE, GREEN];
  const data = res.years.slice(1).map((y) => ({ y: 'Y' + y, ...Object.fromEntries(lines.map((k) => [k, res.s(k)[y]])) }));
  const cpf = res.years.slice(1).map((y) => ({ y: 'Y' + y, on: res.s('cpfAll')[y], off: off.s('cpfAll')[y] }));
  const gain = Number(res.sc.npv5) - Number(off.sc.npv5);
  return (
    <div className="space-y-4">
      <Card title="Five-year cost optimisation" sub={inputs.g.levOn ? `Levers add ${M(gain)} of NPV over years 0 to 5 compared with no levers.` : 'Levers are switched off in the Assumptions. Turn them on to see their effect.'}>
        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <div className="mb-1 text-xs font-semibold text-slate-500">Saving by lever in year 5</div>
            <ResponsiveContainer width="100%" height={260}><BarChart data={bars}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="label" fontSize={10} interval={0} angle={-12} height={50} /><YAxis tickFormatter={tickM} fontSize={11} /><Tooltip formatter={(v: number) => M(v)} /><Bar dataKey="v" name="Saving" fill={NAVY} /></BarChart></ResponsiveContainer>
          </div>
          <div>
            <div className="mb-1 text-xs font-semibold text-slate-500">Saving by lever by year</div>
            <ResponsiveContainer width="100%" height={260}><BarChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="y" fontSize={11} /><YAxis tickFormatter={tickM} fontSize={11} /><Tooltip formatter={(v: number) => M(v)} /><Legend />
              {lines.map((k, i) => <Bar key={k} dataKey={k} name={lab[i]} stackId="a" fill={colors[i]} />)}</BarChart></ResponsiveContainer>
          </div>
        </div>
      </Card>
      <Card title="Run cost per FTE with and without levers" sub="Wage inflation pushes cost up every year. Levers hold it down.">
        <ResponsiveContainer width="100%" height={240}><LineChart data={cpf}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="y" fontSize={11} /><YAxis tickFormatter={tickM} fontSize={11} domain={['auto', 'auto']} /><Tooltip formatter={(v: number) => M(v, 0)} /><Legend />
          <Line dataKey="off" name="No levers" stroke={SLATE} strokeWidth={2} dot={false} /><Line dataKey="on" name="With levers" stroke={NAVY} strokeWidth={3} dot={false} /></LineChart></ResponsiveContainer>
      </Card>
      <Card title="What each lever means">
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li><b>Automation and AI.</b> Fewer FTE for the same output, mostly in routine functions. Needs an owner, a date and a tool budget.</li>
          <li><b>Pyramid and span.</b> A healthier mix of junior and senior staff and fewer layers. Lowers average cost per head.</li>
          <li><b>Lower-cost location.</b> Moving part of the team to a Tier-2 city or a cheaper emirate. Lower pay and rent, with a thinner talent pool.</li>
          <li><b>Seat optimisation.</b> Hybrid working and desk sharing release seats. The fastest facilities saving.</li>
          <li><b>Vendor consolidation.</b> Fewer, larger contracts for software, cloud and network.</li>
        </ul>
        <p className="mt-2 text-xs text-slate-500">Edit the share by year for each lever in Assumptions, under Optimisation levers.</p>
      </Card>
    </div>
  );
};

const Risk: React.FC<{ inputs: Inputs }> = ({ inputs }) => {
  const M = useMoney();
  const sc = useMemo(() => scenarioTable(inputs), [inputs]);
  const g1 = useMemo(() => wageVsScale(inputs), [inputs]);
  const g2 = useMemo(() => attrVsDelay(inputs), [inputs]);
  const tor = useMemo(() => tornado(inputs), [inputs]);
  const td = tor.slice(0, 10).map((t) => ({ name: t.label, low: t.low, high: t.high }));
  return (
    <div className="space-y-4">
      <Card title="Bear, Base and Bull" sub="Same selections, different scenario assumptions">
        <Table head={['Scenario', 'Net saving Y0-Y5', 'NPV Y0-Y5', 'Payback', 'Peak investment', 'Y5 saving']} rows={sc.map((s) => [s.name, M(s.m.net5), M(s.m.npv5), payback(s.m.payback), M(s.m.peakInv), pct(s.m.y5pct)])} />
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Headcount vs wage inflation" sub="NPV of net saving, Y0 to Y5"><Heat xs={g1.xs} ys={g1.ys} v={g1.v} xLabel={g1.xLabel} yLabel={g1.yLabel} fmt={(v) => M(v, 0)} /></Card>
        <Card title="Attrition vs time to first hires" sub="NPV of net saving, Y0 to Y5"><Heat xs={g2.xs} ys={g2.ys} v={g2.v} xLabel={g2.xLabel} yLabel={g2.yLabel} fmt={(v) => M(v, 0)} /></Card>
      </div>
      <Card title="What moves the answer most" sub="Change in five-year NPV when each driver moves down or up (see the labels in the table below)">
        <ResponsiveContainer width="100%" height={360}>
          <BarChart data={td} layout="vertical" margin={{ left: 30 }}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis type="number" tickFormatter={tickM} fontSize={11} /><YAxis type="category" dataKey="name" width={170} fontSize={11} /><Tooltip formatter={(v: number) => M(v)} /><Legend />
            <Bar dataKey="low" name="Driver down" fill={BLUE} /><Bar dataKey="high" name="Driver up" fill={GOLD} /></BarChart>
        </ResponsiveContainer>
        <Table dense head={['Driver', 'Down case', 'Change in NPV', 'Up case', 'Change in NPV']} rows={tor.map((t) => [t.label, t.lowTag, M(t.low), t.highTag, M(t.high)])} />
      </Card>
    </div>
  );
};

const Method: React.FC<{ inputs: Inputs }> = ({ inputs }) => (
  <div className="grid gap-4 lg:grid-cols-2">
    <Card title="How the model works">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
        <li>You set what moves (function headcount and ramp), where it sits today, the destination and city, the operating model and the scenario.</li>
        <li>The engine builds cost bottom-up for each year: salaries, bonus and benefits, attrition, recruiting, facilities, technology, management and admin.</li>
        <li>It prices the same work onshore, adds one-time setup and transition costs, provider fees and the tax effect of transfer pricing.</li>
        <li>It reports net saving, cumulative cash, NPV, IRR and payback, then repeats the run for every model, city and scenario.</li>
        <li>Every number comes from a formula. The Excel file contains the same formulas, so the workbook and this page agree.</li>
        <li>No AI, no server and no data leaves your browser.</li>
      </ol>
    </Card>
    <Card title="What this model does not do" sub="Read before using the numbers in a decision">
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{LIMITS.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </Card>
    <div className="lg:col-span-2">
      <Card title="Labour law and regulation" sub="What the model approximates and what it does not take into account">
        <StatutoryPanel inputs={inputs} />
      </Card>
    </div>
    <Card title="Track after launch" sub="Measures a GCC finance team reviews every quarter">
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{KPI_GOVERNANCE.map((k, i) => <li key={i}><b>{k.k}.</b> {k.why}</li>)}</ul>
    </Card>
  </div>
);
