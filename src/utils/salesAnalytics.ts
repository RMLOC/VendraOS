import { cents } from './saleMath';
import type { Sale, SaleItem, Product } from '../types';

export type ReportPeriod = 'today' | 'week' | 'month' | 'year';

export function periodStart(period: ReportPeriod, now = new Date()): Date {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'week') start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  if (period === 'month') start.setDate(1);
  if (period === 'year') { start.setMonth(0, 1); }
  return start;
}

export function periodBounds(period: ReportPeriod, now = new Date()): [number,number] {
  const start = periodStart(period, now);
  const end = new Date(start);
  if (period === 'today') end.setDate(end.getDate()+1);
  if (period === 'week') end.setDate(end.getDate()+7);
  if (period === 'month') end.setMonth(end.getMonth()+1);
  if (period === 'year') end.setFullYear(end.getFullYear()+1);
  return [start.getTime(),end.getTime()];
}

export function summarizeSales(sales: Sale[], items: SaleItem[], products: Product[]) {
  const completed = sales.filter(s => s.status === 'completed');
  const ids = new Set(completed.map(s => s.id));
  const revenue = completed.reduce((sum, s) => sum + cents(s.total), 0) / 100;
  const methods: Record<string, number> = {};
  for (const sale of completed) {
    const method = sale.payment_method || 'Não informado';
    methods[method] = ((cents(methods[method] || 0)) + cents(sale.total)) / 100;
  }
  const names = new Map(products.map(p => [p.id, p.name]));
  const ranking = new Map<string, { name: string; quantity: number; revenue: number }>();
  let units = 0;
  for (const item of items) {
    if (!ids.has(item.sale_id)) continue;
    const name = item.description || item.name || names.get(item.product_id) || 'Venda livre';
    const key = item.product_id ? 'p:' + item.product_id : 'free:' + name;
    const row = ranking.get(key) || { name, quantity: 0, revenue: 0 };
    row.quantity += item.quantity;
    const gross = cents(item.unit_price) * item.quantity;
    const amount = item.total != null ? cents(item.total) : gross - Math.round(gross * (item.discount || 0) / 100);
    row.revenue = (cents(row.revenue) + amount) / 100;
    units += item.quantity;
    ranking.set(key, row);
  }
  return {
    revenue, count: completed.length, units,
    average: completed.length ? Math.round(cents(revenue) / completed.length) / 100 : 0,
    methods,
    ranking: [...ranking.values()].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue),
  };
}
