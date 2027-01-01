export function eanCheckDigit(twelve: string): string {
  if (!/^\d{12}$/.test(twelve)) throw new Error('A base deve ter 12 dígitos.');
  const sum = [...twelve].reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 3 : 1), 0);
  return String((10 - sum % 10) % 10);
}
export function nextInternalBarcode(existing: (string | undefined)[]): string {
  const used = new Set(existing.map(v => (v || '').trim()));
  for (let n = 0; n < 10000000000; n++) {
    const base = '20' + String(n).padStart(10, '0');
    const code = base + eanCheckDigit(base);
    if (!used.has(code)) return code;
  }
  throw new Error('Não há códigos internos disponíveis.');
}
export function isEan13(value: string): boolean {
  return /^\d{13}$/.test(value) && eanCheckDigit(value.slice(0,12)) === value[12];
}
