import React, { useEffect, useState } from 'react';
import type { ColSpec } from '../model/library';

const show = (v: number, fmt: ColSpec['fmt']): string => {
  if (fmt === 'pct') return String(Math.round(v * 10000) / 100);
  if (fmt === 'usd' || fmt === 'int') return String(Math.round(v * 100) / 100);
  return String(Math.round(v * 10000) / 10000);
};

export const NumField: React.FC<{ value: number; fmt: ColSpec['fmt']; onChange: (v: number) => void; w?: string }> = ({ value, fmt, onChange, w = 'w-20' }) => {
  const [txt, setTxt] = useState(show(value, fmt));
  const [focus, setFocus] = useState(false);
  useEffect(() => { if (!focus) setTxt(show(value, fmt)); }, [value, fmt, focus]);
  return (
    <span className="inline-flex items-center">
      <input
        className={`${w} rounded border border-slate-300 px-1.5 py-0.5 text-right text-xs input-cell focus:border-gold-500 focus:outline-none`}
        value={txt}
        onFocus={() => setFocus(true)}
        onBlur={() => { setFocus(false); }}
        onChange={(e) => {
          setTxt(e.target.value);
          const p = parseFloat(e.target.value.replace(/,/g, ''));
          if (!Number.isNaN(p)) onChange(fmt === 'pct' ? p / 100 : p);
        }}
      />
      {fmt === 'pct' && <span className="ml-0.5 text-[10px] text-slate-400">%</span>}
    </span>
  );
};
