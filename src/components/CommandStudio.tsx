import React, { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Sparkles, Upload } from 'lucide-react';
import { SAMPLES } from '../model/samples';
import { parsePrompt } from '../model/nlp';
import { templateBlob } from '../model/upload';
import type { Inputs } from '../model/types';
import { saveBlob } from '../utils/download';
import { loadPdfLib, looksTabular, parseDelimited, readFiles, readPasted, type ReadResult } from '../ingest/readers';
import { buildPlan } from '../ingest/analyse';
import type { ImportPlan } from '../ingest/types';
import type { Resolved } from '../ingest/resolve';
import { ImportReview } from './ImportReview';

const EXAMPLES = [
  'Move 400 finance, HR and IT operations FTE from the UK to Pune as a BOT',
  'Set up a 300 person captive for a US bank in DIFC Dubai, bear case',
  '200 customer service and 100 finance from Europe to Hyderabad, hybrid model',
];

export const CommandStudio: React.FC<{ inputs: Inputs; setInputs: (i: Inputs) => void }> = ({ inputs, setInputs }) => {
  const [prompt, setPrompt] = useState('');
  const [notes, setNotes] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [review, setReview] = useState<{ plan: ImportPlan; name: string } | null>(null);

  const startReview = (rr: ReadResult, names: string[]): void => {
    const plan = buildPlan(rr.grids, names, rr.warnings, { origins: inputs.origins.map((o) => o.name), models: inputs.models.map((m) => m.name), scen: inputs.scenarios.map((s) => s.name) });
    setReview({ plan, name: names[0] ?? 'Imported case' });
  };
  const onFiles = async (list: FileList | File[] | null | undefined): Promise<void> => {
    const files = list ? Array.from(list) : [];
    if (!files.length) return;
    setBusy(true);
    setNotes([]);
    try {
      const rr = await readFiles(files, loadPdfLib);
      if (!rr.grids.length) setNotes([...rr.warnings.map((w) => w.msg), 'Supported: Excel, CSV, PDF with tables, Word tables, pasted text. Or download the template.']);
      else startReview(rr, files.map((f) => f.name));
    } catch (e) {
      setNotes([`Could not read that file (${String((e as Error)?.message ?? e).slice(0, 80)}). Try the template, or paste the table into the box.`]);
    } finally { setBusy(false); }
  };
  const applyReview = (r: Resolved): void => {
    setInputs(r.inputs);
    setNotes([`Imported ${review?.plan.fileNames.join(', ')}`, ...r.lines.slice(0, 6)]);
    setReview(null);
  };
  const go = (text = prompt): void => {
    if (!text.trim()) return;
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (text.includes('\t') || (lines.length >= 3 && looksTabular(parseDelimited(text)))) { startReview(readPasted(text), ['pasted table']); return; }
    const r = parsePrompt(text, inputs);
    setInputs(r.inputs);
    setNotes(r.notes);
  };

  return (
    <>
    {review && <ImportReview plan={review.plan} base={inputs} fileName={review.name} onApply={applyReview} onCancel={() => setReview(null)} />}
    <div className="card overflow-hidden">
      <div className="grid min-w-0 grid-cols-1 gap-0 lg:grid-cols-[1fr_1.4fr]">
        <div
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); void onFiles(e.dataTransfer.files); }}
          className={`flex min-w-0 flex-col justify-between gap-3 border-b border-slate-200 p-4 lg:border-b-0 lg:border-r ${over ? 'bg-gold-400/10' : 'bg-white'}`}
        >
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-navy-900"><FileSpreadsheet size={16} /> Start from a file</div>
            <p className="mt-1 text-xs text-slate-500">Drop an Excel, CSV, PDF, Word file or an employee list. Messy is fine: title rows, merged headers, totals and typos are handled, and you check the result before it is applied.</p>
          </div>
          <button className="flex h-20 items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 text-sm font-semibold text-slate-600 hover:border-gold-500" onClick={() => fileRef.current?.click()}>
            <Upload size={18} /> {busy ? 'Reading…' : 'Drop file here or click to upload'}
          </button>
          <input ref={fileRef} type="file" multiple accept=".xlsx,.xlsm,.xlsb,.xls,.ods,.csv,.tsv,.txt,.json,.pdf,.docx,.html,.htm" className="hidden" onChange={(e) => { void onFiles(e.target.files); e.target.value = ''; }} />
          <div className="flex flex-wrap items-center gap-2">
            <select className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm" value="" onChange={(e) => { const s = SAMPLES.find((x) => x.id === e.target.value); if (s) { setInputs(s.make()); setNotes(['Loaded sample: ' + s.name, s.blurb]); } }}>
              <option value="">Load sample data…</option>
              {SAMPLES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <button className="btn-ghost !px-3 !py-2 text-xs" onClick={() => saveBlob(templateBlob(inputs), 'GCC FPA Studio input template.xlsx')}><Download size={14} /> Template</button>
          </div>
        </div>
        <div className="p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-navy-900"><Sparkles size={16} /> Describe the centre in plain words</div>
          <p className="mt-1 text-xs text-slate-500">Type a sentence, or paste a table copied from Excel, Word or an email. A built-in reader picks out the numbers, places, functions and model. No AI service and no internet needed.</p>
          <textarea
            className="mt-2 h-20 w-full resize-none rounded-lg border border-slate-300 p-2 text-sm focus:border-gold-500 focus:outline-none"
            placeholder="Example: Move 400 finance, HR and IT operations FTE from the UK to Pune as a BOT"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) go(); }}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button className="btn-primary" onClick={() => go()}>Build the model</button>
            {EXAMPLES.map((x) => <button key={x} className="chip border-slate-300 bg-slate-50 text-slate-600 hover:bg-slate-100" onClick={() => { setPrompt(x); go(x); }}>{x.length > 46 ? x.slice(0, 44) + '…' : x}</button>)}
          </div>
          {notes.length > 0 && (
            <ul className="mt-3 space-y-0.5 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">{notes.map((n, i) => <li key={i}>{i === 0 ? <b>{n}</b> : n}</li>)}</ul>
          )}
        </div>
      </div>
    </div>
    </>
  );
};
