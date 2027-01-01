import assert from 'node:assert/strict';
import { build } from 'esbuild';
const load = async path => {
  const result = await build({entryPoints:[path],bundle:true,write:false,format:'esm',platform:'node'});
  return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
};
const {nextInternalBarcode,eanCheckDigit,isEan13} = await load('src/utils/barcode.ts');
assert.equal(eanCheckDigit('789123456789'),'5');
const first = nextInternalBarcode([]);
assert.ok(isEan13(first));
const second = nextInternalBarcode([first,undefined]);
assert.notEqual(first,second);
assert.ok(isEan13(second));
assert.equal(isEan13(first.slice(0,12)+'x'),false);
const {closeOnBackdrop} = await load('src/utils/closeOnBackdrop.ts');
let closed = 0; const backdrop = {}; const handler = closeOnBackdrop(()=>closed++);
handler({target:{},currentTarget:backdrop}); assert.equal(closed,0);
handler({target:backdrop,currentTarget:backdrop}); assert.equal(closed,1);
console.log('Códigos de barras e fechamento externo verificados.');
