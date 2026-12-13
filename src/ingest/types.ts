export type Cell = string | number | null;

export interface RawGrid {
  source: string; // file name
  kind: 'sheet' | 'csv' | 'pdf' | 'docx' | 'text' | 'json';
  label: string; // sheet name, "page 2", "table 1"
  rows: Cell[][];
  hiddenRows?: number;
  errorCells?: number;
  texts?: string[]; // free text lines outside tables (Word, PDF)
}

export type Level = 'error' | 'warn' | 'info';
export interface Warning { level: Level; msg: string }

export type Role = 'label' | 'locfte' | 'target' | 'current' | 'fte' | 'salary' | 'costTotal' | 'location' | 'attrition' | 'total' | 'other';

export interface ColPlan { idx: number; header: string; role: Role; numeric: number; year?: number }

export interface RowPlan {
  id: string;
  rowIdx: number;
  label: string;
  fn: string | null;
  conf: number;
  alt: string[];
  nums: Record<number, number | null>; // column index -> value
  texts: Record<number, string>; // column index -> text (locations)
  included: boolean;
  kind: 'data' | 'total' | 'subtotal';
  note?: string;
  fteOverride?: number | null;
}

export interface TablePlan {
  id: string;
  gridIdx: number;
  title: string; // "Sheet 'HC plan', rows 4 to 15"
  headerRow: number;
  cols: ColPlan[];
  fteCols: number[]; // columns added together to give headcount (usually one)
  salTarget: 'dest' | 'onshore';
  salMult: number; // unit multiplier read from the salary header (lakhs, thousands)
  salCol: number | null;
  costCol: number | null;
  locCol: number | null;
  ccy: 'USD' | 'INR' | 'AED' | 'GBP' | 'EUR';
  salMonthly: boolean;
  rows: RowPlan[];
  totals: { label: string; value: number }[];
  score: number;
  headerless: boolean;
  transposed: boolean;
}

export type SettingKey = 'dest' | 'city' | 'origin' | 'model' | 'scenario' | 'regulated' | 'discount' | 'attrition' | 'markup' | 'displaced' | 'name';
export interface SettingHit {
  id: string;
  key: SettingKey;
  raw: string;
  label: string; // human description, e.g. "Destination: India"
  num?: number; // 1-based index or fraction, depending on key
  text?: string;
  conf: number;
  on: boolean;
}

export interface ImportPlan {
  fileNames: string[];
  grids: RawGrid[];
  tables: TablePlan[];
  useTables: number[]; // indices into tables
  combine: boolean; // true = add the chosen tables together
  settings: SettingHit[];
  warnings: Warning[];
  freeText: string; // text for the prompt reader fallback
  useSalaries: boolean;
}
