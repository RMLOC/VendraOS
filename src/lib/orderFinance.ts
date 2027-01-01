import { db } from './db';
import type { Sale, ServiceOrder } from '../types';
import { cents } from '../utils/saleMath';
import { orderRevenue, orderRevenueEvents, orderPaymentEvents } from '../utils/finance';

export async function changeOrderStatus(storeId: number, id: number, status: ServiceOrder['status'], budget?: number) {
  return db.transaction('rw', [db.service_orders], async () => {
    const order = await db.service_orders.get(id);
    if (!order || order.store_id !== storeId) throw new Error('Ordem não encontrada.');
    if (order.status === status) return;
    if (order.paid_at) throw new Error('Estorne o recebimento antes de alterar o status.');
    const amount = budget ?? order.budget ?? 0;
    if (status === 'completed' && (!Number.isFinite(amount) || cents(amount) <= 0)) throw new Error('Informe o valor final da ordem.');
    const now = new Date().toISOString();
    const events = orderRevenueEvents(order);
    if (status === 'completed') events.push({at:now,amount:cents(amount)/100});
    else if (order.status === 'completed' && orderRevenue(order)) events.push({at:now,amount:-orderRevenue(order)});
    await db.service_orders.update(id, { status, budget: cents(amount)/100, revenue_events:events,
      completed_at: status === 'completed' ? now : undefined });
  });
}
export async function receiveOrder(storeId: number, id: number, method: NonNullable<Sale['payment_method']>) {
  return db.transaction('rw', [db.service_orders, db.cash_registers, db.cash_transactions], async () => {
    const order = await db.service_orders.get(id);
    if (!order || order.store_id !== storeId || !orderRevenue(order) || order.paid_at) throw new Error('Ordem indisponível para recebimento.');
    const register = method === 'cash'
      ? await db.cash_registers.where('store_id').equals(storeId).and(r => r.status === 'open').first() : undefined;
    if (method === 'cash' && register?.id == null) throw new Error('Abra o caixa para receber em dinheiro.');
    const now = new Date().toISOString();
    await db.service_orders.update(id, { paid_at: now, payment_method: method, cash_register_id: register?.id,
      payment_events:[...orderPaymentEvents(order),{at:now,amount:orderRevenue(order)}] });
    if (register?.id != null) await db.cash_transactions.add({ cash_register_id: register.id, order_id: id,
      type: 'sale', amount: orderRevenue(order), description: 'Recebimento OS #' + id, created_at: now });
  });
}
export async function refundOrder(storeId: number, id: number) {
  return db.transaction('rw', [db.service_orders, db.cash_registers, db.cash_transactions], async () => {
    const order = await db.service_orders.get(id);
    if (!order || order.store_id !== storeId || !order.paid_at) throw new Error('Recebimento não encontrado.');
    if (order.payment_method === 'cash') {
      const register = await db.cash_registers.where('store_id').equals(storeId).and(r => r.status === 'open').first();
      if (register?.id == null) throw new Error('Abra o caixa para registrar o estorno em dinheiro.');
      await db.cash_transactions.add({ cash_register_id: register.id, order_id: id, type: 'withdrawal',
        amount: orderRevenue(order), description: 'Estorno OS #' + id, created_at: new Date().toISOString() });
    }
    await db.service_orders.update(id, { paid_at: undefined, payment_method: undefined, cash_register_id: undefined,
      payment_events:[...orderPaymentEvents(order),{at:new Date().toISOString(),amount:-orderRevenue(order)}] });
  });
}
