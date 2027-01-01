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

export function generateSkuCode(name: string, category = ''): string {
  const clean = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
  const parts = [...clean(name), ...clean(category)];
  const prefix = (parts.slice(0, 3).map(p => p.slice(0, 3)).join('-') || 'PRD');
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return prefix + '-' + suffix;
}
