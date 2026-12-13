import React, { useState } from 'react';
import { FileSpreadsheet, Presentation } from 'lucide-react';
import type { Inputs } from '../model/types';

export const ExportBar: React.FC<{ inputs: Inputs }> = ({ inputs }) => {
  const [busy, setBusy] = useState<'' | 'xlsx' | 'pptx'>('');
  const [msg, setMsg] = useState('');
  const go = async (kind: 'xlsx' | 'pptx'): Promise<void> => {
    setBusy(kind);
    setMsg('');
    try {
      if (kind === 'xlsx') { const m = await import('../exporters/excelGenerator'); await m.downloadExcel(inputs); }
      else { const m = await import('../exporters/pptxGenerator'); await m.downloadDeck(inputs); }
      setMsg(kind === 'xlsx' ? 'Excel downloaded' : 'Deck downloaded');
    } catch (e) {
      setMsg('Export failed: ' + (e instanceof Error ? e.message : 'unknown error'));
    } finally { setBusy(''); }
  };
  return (
    <div className="flex items-center gap-2">
      {msg && <span className="hidden text-xs text-slate-300 md:inline">{msg}</span>}
      <button className="btn-gold !py-1.5" disabled={!!busy} onClick={() => void go('xlsx')}><FileSpreadsheet size={16} /> {busy === 'xlsx' ? 'Building…' : 'Excel model'}</button>
      <button className="btn-gold !py-1.5" disabled={!!busy} onClick={() => void go('pptx')}><Presentation size={16} /> {busy === 'pptx' ? 'Building…' : 'Executive deck'}</button>
    </div>
  );
};
