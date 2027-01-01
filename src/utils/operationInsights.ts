export function localDateKey(date = new Date()): string {
  return date.getFullYear() + '-' + String(date.getMonth()+1).padStart(2,'0') + '-' + String(date.getDate()).padStart(2,'0');
}
export function deliveryState(order: {status: string; estimated_delivery?: string}, today = localDateKey()): 'overdue' | 'today' | 'upcoming' | 'none' {
  if (order.status === 'completed' || order.status === 'cancelled' || !order.estimated_delivery) return 'none';
  const due = order.estimated_delivery.slice(0,10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return 'none';
  return due < today ? 'overdue' : due === today ? 'today' : 'upcoming';
}
export function reorderQuantity(quantity: number, minimum: number): number {
  if (!Number.isFinite(quantity) || !Number.isFinite(minimum) || quantity > minimum) return 0;
  return Math.max(0, Math.ceil(Math.max(1, minimum * 2) - quantity));
}
