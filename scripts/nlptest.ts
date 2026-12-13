import { defaultInputs } from '../src/model/library';
import { parsePrompt } from '../src/model/nlp';
const tests = [
  'Move 300 finance and IT operations FTE from the UK to Pune as a BOT',
  'Set up a 500 person captive in Dubai free zone for a US parent, bear case',
  '200 customer service, 100 finance and 60 hr from Europe to Bengaluru hybrid model with pillar two',
  'Relocate our existing India centre of 150 data and AI staff to Abu Dhabi, managed service',
  'engineering centre in Hyderabad for a German company, attrition 18%, discount rate of 12%',
];
for (const t of tests) {
  const r = parsePrompt(t, defaultInputs());
  console.log('>', t, '\n  ', r.notes.join(' | '));
}
