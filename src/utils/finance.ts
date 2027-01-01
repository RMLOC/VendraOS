import type { Sale, ServiceOrder } from '../types';
import { cents } from './saleMath';

export function orderRevenue(order: ServiceOrder): number {
  return order.status === 'completed' && Number.isFinite(order.budget) && (order.budget ?? 0) > 0
    ? cents(order.budget!) / 100 : 0;
}
export function orderRecognitionDate(order: ServiceOrder): string {
  return order.completed_at || order.created_at;
}
export function orderRevenueEvents(order: ServiceOrder): {at:string; amount:number}[] {
  if (order.revenue_events) return order.revenue_events;
  const amount = orderRevenue(order);
  return amount ? [{at:orderRecognitionDate(order),amount}] : [];
}
export function orderPaymentEvents(order: ServiceOrder): {at:string; amount:number}[] {
  if (order.payment_events) return order.payment_events;
  return order.paid_at ? [{at:order.paid_at,amount:cents(order.budget || 0)/100}] : [];
}
export function financialEvents(sales: Sale[], orders: ServiceOrder[]) {
  const events: {source:'sale'|'order'; id:number | undefined; kind:'revenue'|'payment'; at:string; amount:number}[] = [];
  for (const sale of sales) {
    if (sale.status !== 'completed' && !(sale.status === 'cancelled' && sale.cancelled_at)) continue;
    for (const kind of ['revenue','payment'] as const) {
      events.push({source:'sale',id:sale.id,kind,at:sale.created_at,amount:sale.total});
      if (sale.status === 'cancelled' && sale.cancelled_at) events.push({source:'sale',id:sale.id,kind,at:sale.cancelled_at,amount:-sale.total});
    }
  }
  for (const order of orders) {
    for (const e of orderRevenueEvents(order)) events.push({source:'order',id:order.id,kind:'revenue',...e});
    for (const e of orderPaymentEvents(order)) events.push({source:'order',id:order.id,kind:'payment',...e});
  }
  return events;
}
export function financialSummary(sales: Sale[], orders: ServiceOrder[], start: number, end = Infinity) {
  const events = financialEvents(sales,orders).filter(e => {
    const time = new Date(e.at).getTime(); return time >= start && time < end;
  });
  const sum = (source?:'sale'|'order', kind:'revenue'|'payment' = 'revenue') =>
    events.filter(e=>e.kind===kind && (!source || e.source===source)).reduce((n,e)=>n+cents(e.amount),0)/100;
  const outstanding = orders.filter(o=>o.status==='completed' && !o.paid_at)
    .reduce((n,o)=>n+cents(orderRevenue(o)),0)/100;
  return {saleRevenue:sum('sale'),orderRevenue:sum('order'),revenue:sum(),received:sum(undefined,'payment'),outstanding};
}
