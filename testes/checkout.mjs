import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

let state;
function reset() {
  state = { sales: [], sale_items: [], inventory: [{id:1, store_id:1, product_id:5, quantity:4}],
    cash_registers: [{id:1, store_id:1, status:'open'}], cash_transactions: [], audit_logs: [] };
}
function table(name) {
  const rows = () => state[name];
  function query(test) {
    return { and: fn => query(row => test(row) && fn(row)),
      first: async () => rows().find(test), toArray: async () => rows().filter(test) };
  }
  return {
    where: key => ({ equals: value => query(row => row[key] === value) }),
    get: async id => rows().find(row => row.id === id),
    add: async row => { const id = Math.max(0,...rows().map(r=>r.id))+1; rows().push({...row,id}); return id; },
    update: async (id, changes) => { const row = rows().find(r=>r.id===id); if (row) Object.assign(row, changes); },
  };
}
const mock = Object.fromEntries(['sales','sale_items','inventory','cash_registers','cash_transactions','audit_logs'].map(n=>[n,table(n)]));
mock.transaction = async (_mode, _tables, fn) => {
  const before = structuredClone(state);
  try { return await fn(); } catch (e) { state = before; throw e; }
};
globalThis.checkoutTestDb = mock;
const result = await build({ entryPoints:['src/lib/saleOperations.ts'], bundle:true, write:false, platform:'node',
  format:'esm', plugins:[{name:'test-db', setup(b) {
    b.onResolve({filter:/^\.\/db$/}, () => ({path:'db', namespace:'test-db'}));
    b.onLoad({filter:/.*/, namespace:'test-db'}, () => ({contents:'export const db = globalThis.checkoutTestDb;'}));
  }}] });
const { recordSale, cancelSale } = await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const source = readFileSync('src/utils/saleMath.ts','utf8');
const math = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const { saleTotals } = await import('data:text/javascript;base64,'+Buffer.from(math).toString('base64'));
const cashBuild = await build({entryPoints:['src/utils/cashMath.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const { cashBalance } = await import('data:text/javascript;base64,'+Buffer.from(cashBuild.outputFiles[0].text).toString('base64'));
assert.equal(cashBalance(100,[{type:'opening',amount:100},{type:'sale',amount:25.35},{type:'deposit',amount:10},{type:'withdrawal',amount:5.15}]),130.2);
assert.equal(saleTotals([{quantity:3,unit_price:0.1,discount:0}], 0).total,0.3);
assert.equal(saleTotals([{quantity:2,unit_price:50,discount:10}], 10).total,81);
const item = {product_id:5,name:'Cabo',quantity:2,unit_price:10,discount:0,isFreeSale:false};
reset();
const sale = await recordSale(1,1,[item],'cash',10,'Cliente',25);
assert.equal(sale.total,18); assert.equal(sale.change_amount,7);
assert.equal(state.inventory[0].quantity,2); assert.equal(state.cash_transactions[0].amount,18);
await cancelSale(1,1,sale.id);
assert.equal(state.inventory[0].quantity,4); assert.equal(state.cash_transactions[1].type,'withdrawal');
await assert.rejects(()=>cancelSale(1,1,sale.id));
reset();
await assert.rejects(()=>recordSale(1,1,[item,{...item,quantity:3}],'pix',0,''));
assert.equal(state.inventory[0].quantity,4); assert.equal(state.sales.length,0);
state.cash_registers=[];
await assert.rejects(()=>recordSale(1,1,[item],'cash',0,''));
await assert.rejects(()=>recordSale(1,1,[item],'pix',0,'') .then(async s => { await cancelSale(2,1,s.id); }));
console.log('Testes de venda, estoque, caixa e cancelamento concluídos com banco simulado.');

reset();
const free = {name:'Serviço avulso',quantity:2,unit_price:25.90,discount:0,isFreeSale:true};
const freeSale = await recordSale(1,1,[free],'cash',0,'',60);
assert.equal(freeSale.total,51.80);
assert.equal(freeSale.change_amount,8.20);
assert.equal(state.inventory[0].quantity,4);
assert.equal(state.sale_items[0].product_id,undefined);
assert.equal(state.cash_transactions[0].amount,51.80);
await cancelSale(1,1,freeSale.id);
assert.equal(state.inventory[0].quantity,4);
assert.equal(state.sales[0].status,'cancelled');
const moneyBuild = await build({entryPoints:['src/utils/moneyInput.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const { parseMoneyInput } = await import('data:text/javascript;base64,'+Buffer.from(moneyBuild.outputFiles[0].text).toString('base64'));
for (const [input, expected] of [['25,90',25.9],['25.90',25.9],['R$ 1.234,56',1234.56],['0,50',0.5],['10',10]]) {
  assert.equal(parseMoneyInput(input),expected);
}
for (const input of ['', '-5', '1,2,3','abc','12.3456']) assert.equal(parseMoneyInput(input),undefined);
console.log('Venda livre, troco e valores em reais verificados.');
