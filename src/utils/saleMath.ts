export function cents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100);
}
export function saleTotals(items: { quantity: number; unit_price: number; discount: number }[], percent: number) {
  const subtotalCents = items.reduce((sum, i) => sum + cents(i.unit_price) * i.quantity, 0);
  const itemDiscount = items.reduce((sum, i) => sum + Math.round(cents(i.unit_price) * i.quantity * i.discount / 100), 0);
  const globalDiscount = Math.round((subtotalCents - itemDiscount) * Math.max(0, Math.min(100, percent)) / 100);
  return { subtotal: subtotalCents / 100, discount: (itemDiscount + globalDiscount) / 100,
    globalDiscount: globalDiscount / 100, total: Math.max(0, subtotalCents - itemDiscount - globalDiscount) / 100 };
}
