import assert from 'node:assert/strict';
import { build } from 'esbuild';
let state;
const names=['sales','sale_items','inventory','cash_registers','cash_transactions','audit_logs','service_orders'];
function reset() {
  state=Object.fromEntries(names.map(n=>[n,[]]));
  state.cash_registers=[{id:1,store_id:1,status:'open'}];
  state.service_orders=[{id:1,store_id:1,status:'pending',budget:120,created_at:'2026-12-01T12:00:00Z'}];
}
function table(n) {
  const rows=()=>state[n];
  const query=fn=>({and:next=>query(r=>fn(r)&&next(r)),first:async()=>rows().find(fn),toArray:async()=>rows().filter(fn)});
  return {where:k=>({equals:v=>query(r=>r[k]===v)}),get:async id=>rows().find(r=>r.id===id),
    add:async row=>{const id=Math.max(0,...rows().map(r=>r.id))+1;rows().push({...row,id});return id;},
    update:async(id,change)=>{const r=rows().find(x=>x.id===id);if(r) Object.assign(r,change);} };
}
const db=Object.fromEntries(names.map(n=>[n,table(n)]));
db.transaction=async(_mode,_tables,fn)=>{const previous=structuredClone(state);try{return await fn();}catch(e){state=previous;throw e;}};
globalThis.financeTestDb=db;
const bundle=await build({stdin:{contents:`
  export * from './src/lib/orderFinance';
  export * from './src/lib/saleOperations';
  export * from './src/utils/finance';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',
  plugins:[{name:'mock-db',setup(b){
    b.onResolve({filter:/^\.\/db$/},()=>({path:'db',namespace:'mock-db'}));
    b.onLoad({filter:/.*/,namespace:'mock-db'},()=>({contents:'export const db=globalThis.financeTestDb;'}));
  }}]});
const {changeOrderStatus,receiveOrder,refundOrder,recordSale,cancelSale,financialSummary}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
reset();
await changeOrderStatus(1,1,'completed',120);
await changeOrderStatus(1,1,'completed',120);
let summary=()=>financialSummary(state.sales,state.service_orders,0);
assert.equal(summary().revenue,120); assert.equal(summary().received,0); assert.equal(summary().outstanding,120);
await receiveOrder(1,1,'cash');
assert.equal(summary().revenue,120); assert.equal(summary().received,120); assert.equal(summary().outstanding,0);
assert.equal(state.cash_transactions[0].amount,120);
await assert.rejects(()=>receiveOrder(1,1,'pix'));
await assert.rejects(()=>changeOrderStatus(1,1,'cancelled'));
await refundOrder(1,1);
assert.equal(summary().revenue,120); assert.equal(summary().received,0); assert.equal(summary().outstanding,120);
assert.equal(state.cash_transactions[1].type,'withdrawal');
await changeOrderStatus(1,1,'cancelled');
assert.equal(summary().revenue,0); assert.equal(summary().outstanding,0);
await changeOrderStatus(1,1,'completed',150);
assert.equal(summary().revenue,150);
const sale=await recordSale(1,1,[{name:'Serviço livre',quantity:1,unit_price:50,discount:0,isFreeSale:true}],'pix',0,'');
assert.equal(summary().revenue,200); assert.equal(summary().received,50);
await cancelSale(1,1,sale.id);
assert.equal(summary().revenue,150); assert.equal(summary().received,0);
state.cash_registers=[];
await assert.rejects(()=>receiveOrder(1,1,'cash'));
await assert.rejects(()=>changeOrderStatus(1,1,'completed',0).then(()=>changeOrderStatus(1,1,'pending')).then(()=>changeOrderStatus(1,1,'completed',0)));
const cross=financialSummary([{id:1,status:'cancelled',total:100,created_at:'2026-12-20T12:00:00Z',cancelled_at:'2027-01-03T12:00:00Z'}],[],
  Date.parse('2027-01-01T00:00:00Z'));
assert.equal(cross.revenue,-100); assert.equal(cross.received,-100);
console.log('Financeiro testado com banco simulado: venda, OS, recebimento, estorno, caixa e períodos.');
