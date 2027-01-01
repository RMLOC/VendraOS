import { db } from './db';
import { queueRemoteUpsert } from './syncBridge';
import type { Sale } from '../types';
import { saleTotals, cents } from '../utils/saleMath';

export interface CheckoutItem {
  product_id?: number; name: string; quantity: number; unit_price: number; discount: number; isFreeSale: boolean;
}
export async function recordSale(storeId: number, userId: number, items: CheckoutItem[],
  method: NonNullable<Sale['payment_method']>, percent: number, customer: string, received?: number) {
  if (!items.length || items.some(i => !Number.isInteger(i.quantity) || i.quantity <= 0 ||
    !Number.isFinite(i.unit_price) || i.unit_price <= 0 || !Number.isFinite(i.discount) || i.discount < 0 || i.discount > 100)) {
    throw new Error('Confira os itens e valores da venda.');
  }
  const totals = saleTotals(items, percent);
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) throw new Error('Desconto inválido.');
  if (method === 'cash' && received != null && (!Number.isFinite(received) || cents(received) < cents(totals.total))) {
    throw new Error('O valor recebido é menor que o total.');
  }
  return db.transaction('rw', [db.sales, db.sale_items, db.inventory, db.cash_registers, db.cash_transactions, db.audit_logs], async () => {
    const register = method === 'cash' ? await db.cash_registers.where('store_id').equals(storeId).and(r => r.status === 'open').first() : undefined;
    if (method === 'cash' && register?.id == null) throw new Error('Abra o caixa antes de receber em dinheiro.');
    const now = new Date().toISOString();
    for (const item of items) {
      if (item.isFreeSale) continue;
      if (item.product_id == null) throw new Error('Produto inválido.');
      const inv = await db.inventory.where('product_id').equals(item.product_id).and(i => i.store_id === storeId).first();
      if (inv?.id == null || inv.quantity < item.quantity) throw new Error('Estoque insuficiente para ' + item.name + '.');
      await db.inventory.update(inv.id, { quantity: inv.quantity - item.quantity, last_movement_at: now });
    }
    const sale: Sale = { store_id: storeId, cashier_id: userId, subtotal: totals.subtotal, discount: totals.discount,
      discount_percentage: percent, total: totals.total, status: 'completed', payment_method: method,
      customer_name: customer.trim() || undefined, cash_register_id: register?.id,
      change_amount: method === 'cash' && received != null ? Math.max(0, cents(received)-cents(totals.total))/100 : undefined,
      created_at: now, sync_status: 'pending' };
    const id = await db.sales.add(sale);
    await queueRemoteUpsert({ table: 'sales', localId: id, storeId, payload: { ...sale, id, updated_at: new Date().toISOString() } });
    for (const i of items) await db.sale_items.add({ sale_id: id, product_id: i.product_id, quantity: i.quantity,
      unit_price: i.unit_price, discount: i.discount, total: (cents(i.unit_price)*i.quantity - Math.round(cents(i.unit_price)*i.quantity*i.discount/100))/100,
      description: i.name });
    if (register?.id != null) await db.cash_transactions.add({ cash_register_id: register.id, sale_id: id,
      type: 'sale', amount: totals.total, description: 'Venda #' + id, created_at: now });
    await db.audit_logs.add({ store_id: storeId, user_id: userId, action: 'sale.created', table: 'sales',
      record_id: String(id), new_values: JSON.stringify({ total: totals.total }), created_at: now });
    return { id, ...sale, items, ...totals };
  });
}

export async function cancelSale(storeId: number, userId: number, saleId: number) {
  return db.transaction('rw', [db.sales, db.sale_items, db.inventory, db.cash_registers, db.cash_transactions, db.audit_logs], async () => {
    const sale = await db.sales.get(saleId);
    if (!sale || String(sale.store_id) !== String(storeId) || sale.status !== 'completed') throw new Error('Venda indisponível para cancelamento.');
    let registerId: number | undefined;
    if (sale.payment_method === 'cash' && sale.cash_register_id != null) {
      const register = await db.cash_registers.where('store_id').equals(storeId).and(r => r.status === 'open').first();
      if (register?.id == null) throw new Error('Abra um caixa para registrar a devolução em dinheiro.');
      registerId = register.id;
    }
    const now = new Date().toISOString();
    const items = await db.sale_items.where('sale_id').equals(saleId).toArray();
    for (const item of items) {
      if (item.product_id == null) continue;
      const inv = await db.inventory.where('product_id').equals(item.product_id).and(i => i.store_id === storeId).first();
      if (inv?.id == null) throw new Error('Estoque do produto não encontrado.');
      await db.inventory.update(inv.id, { quantity: inv.quantity + item.quantity, last_movement_at: now });
    }
    await db.sales.update(saleId, { status: 'cancelled', cancelled_at: now });
    await queueRemoteUpsert({ table: 'sales', localId: saleId, storeId, payload: { id: saleId, status: 'cancelled', cancelled_at: now, updated_at: now } });
    if (registerId != null) await db.cash_transactions.add({ cash_register_id: registerId, sale_id: saleId,
      type: 'withdrawal', amount: sale.total, description: 'Devolução da venda #' + saleId, created_at: now });
    await db.audit_logs.add({ store_id: storeId, user_id: userId, action: 'sale.cancelled', table: 'sales',
      record_id: String(saleId), created_at: now });
  });
}
