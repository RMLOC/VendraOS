import assert from 'node:assert/strict';
import { build } from 'esbuild';
const bundle = await build({entryPoints:['src/utils/salesAnalytics.ts'],bundle:true,write:false,format:'esm'});
const { summarizeSales, periodStart, periodBounds } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const sales = [
  { id: 1, status: 'completed', total: 80, payment_method: 'pix' },
  { id: 2, status: 'completed', total: 20, payment_method: 'cash' },
  { id: 3, status: 'cancelled', total: 500, payment_method: 'pix' },
];
const items = [
  { sale_id: 1, product_id: 7, quantity: 2, unit_price: 40, discount: 0 },
  { sale_id: 2, description: 'Serviço livre', quantity: 1, unit_price: 20, discount: 0 },
  { sale_id: 3, product_id: 7, quantity: 10, unit_price: 50, discount: 0 },
];
const r = summarizeSales(sales, items, [{ id: 7, name: 'Cabo' }]);
assert.equal(r.revenue, 100);
assert.equal(r.count, 2);
assert.equal(r.average, 50);
assert.equal(r.units, 3);
assert.equal(r.ranking[0].name, 'Cabo');
assert.equal(r.ranking[0].revenue, 80);
assert.equal(r.methods.pix, 80);
assert.equal(summarizeSales([], [], []).average, 0);
assert.equal(periodStart('week', new Date(2026, 11, 27)).getDate(), 21);
assert.equal(periodStart('month', new Date(2026, 11, 27)).getDate(), 1);
assert.equal(periodStart('year', new Date(2026, 11, 27)).getMonth(), 0);
console.log('Testes de indicadores concluídos.');

const discounted = summarizeSales([{id:1,status:'completed',total:27}], [{sale_id:1,quantity:3,unit_price:10,discount:10}], []);
assert.equal(discounted.ranking[0].revenue,27);
const pennies = summarizeSales([{id:1,status:'completed',total:0.1},{id:2,status:'completed',total:0.2}],[],[]);
assert.equal(pennies.revenue,0.3);
assert.equal(pennies.average,0.15);
const [start,end] = periodBounds('month',new Date(2026,11,30));
assert.equal(start,new Date(2026,11,1).getTime());
assert.equal(end,new Date(2027,0,1).getTime());
