export function parseMoneyInput(input: string): number | undefined {
  let value = input.trim().replace(/^R\$\s*/, '').replace(/\s/g, '');
  if (!value) return undefined;
  if (value.includes(',')) {
    if (!/^\d+(?:\.\d{3})*,\d{1,2}$/.test(value)) return undefined;
    value = value.replace(/\./g, '').replace(',', '.');
  } else if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return undefined;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount*100)/100 : undefined;
}
