import { writeFileSync } from 'fs';
import { buildWorkbook } from '../src/exporters/excelGenerator';
import { buildDeck } from '../src/exporters/pptxGenerator';
import { defaultInputs } from '../src/model/library';
(async () => {
  const inp = defaultInputs();
  const wb = await buildWorkbook(inp, true);
  writeFileSync('/tmp/gcc.xlsx', Buffer.from(await wb.xlsx.writeBuffer()));
  const p = await buildDeck(inp);
  writeFileSync('/tmp/gcc.pptx', Buffer.from((await p.write({ outputType: 'nodebuffer' })) as ArrayBuffer));
  console.log('ok');
})();
