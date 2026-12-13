import React, { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Sparkles, Upload } from 'lucide-react';
import { SAMPLES } from '../model/samples';
import { parsePrompt } from '../model/nlp';
import { readWorkbook, templateBlob } from '../model/upload';
import type { Inputs } from '../model/types';
import { saveBlob } from '../utils/download';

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

  const onFile = async (f: File | undefined): Promise<void> => {
    if (!f) return;
    setBusy(true);
    try {
      const r = await readWorkbook(f, inputs);
      setInputs(r.inputs);
      setNotes(['Read ' + f.name, ...r.notes]);
    } catch {
      setNotes(['Could not read that file. Use an .xlsx, .xls or .csv, or download the template.']);
    } finally { setBusy(false); }
  };
  const go = (text = prompt): void => {
    if (!text.trim()) return;
    const r = parsePrompt(text, inputs);
    setInputs(r.inputs);
    setNotes(r.notes);
  };

  return (
    <div className="card overflow-hidden">
      <div className="grid gap-0 lg:grid-cols-[1fr_1.4fr]">
        <div
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); void onFile(e.dataTransfer.files[0]); }}
          className={`flex flex-col justify-between gap-3 border-b border-slate-200 p-4 lg:border-b-0 lg:border-r ${over ? 'bg-gold-400/10' : 'bg-white'}`}
        >
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-navy-900"><FileSpreadsheet size={16} /> Start from a file</div>
            <p className="mt-1 text-xs text-slate-500">Drop an Excel or CSV with one row per function and the target headcount. Add rows for destination, origin, model and city if you like.</p>
          </div>
          <button className="flex h-20 items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 text-sm font-semibold text-slate-600 hover:border-gold-500" onClick={() => fileRef.current?.click()}>
            <Upload size={18} /> {busy ? 'Reading…' : 'Drop file here or click to upload'}
          </button>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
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
          <p className="mt-1 text-xs text-slate-500">A built-in reader picks out the numbers, places, functions and model. No AI service and no internet needed.</p>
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
  );
};
