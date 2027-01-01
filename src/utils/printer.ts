export interface PrintOptions {
  copies?: number;
  feedLines?: number;
  align?: 'left' | 'center' | 'right';
}

// ESC/POS commands for 80mm thermal printers
export const ESC = '\x1B';
export const GS = '\x1D';

// Initialize printer
export const initPrinter = () => {
  return (
    '\x1B\x40' // Initialize
  );
};

// Feed lines and cut
export const printAndCut = (lines?: number) => {
  if (lines) {
    return '\x0A'.repeat(lines) + '\x1D\x56\x00';
  }
  return '\x0A\x0A\x0A\x1D\x56\x00';
};

// Text alignment
export const align = (mode: 'left' | 'center' | 'right') => {
  const codes = { left: 0, center: 1, right: 2 };
  return `\x1B\x61${String.fromCharCode(codes[mode])}`;
};

// Bold on/off
export const bold = (on: boolean) => {
  return on ? '\x1B\x45\x01' : '\x1B\x45\x00';
};

// Font size (normal, double height/width)
export const fontSize = (height?: number, width?: number) => {
  const h = height || 1;
  const w = width || 1;
  const code = (h << 4) | w;
  return `\x1D\x21${String.fromCharCode(code)}`;
};

// Open cash drawer
export const openCashDrawer = () => {
  return '\x1B\x70\x00\x19\xFA'; // Pulse pin 0, 0.5s duration, 2s interval
};

// QR Code (requires proper implementation)
export const qrCode = (data: string) => {
  const code = `\\x1D\\x28\\x29\\x31\\x50\\x30${String.fromCharCode(data.length)}\\x1D\\x28\\x29\\x31\\x4B\\x30\\x30`;
  // Simplified - full implementation needs encoding
  return code + data;
};

// Print receipt text
export const printReceipt = (content: string): string => {
  return initPrinter() + content + printAndCut(2);
};

// Generate standard receipt
export const generateReceipt = (receiptData: {
  logo?: string;
  storeName: string;
  storeAddress: string;
  storePhone?: string;
  date: string;
  receiptNumber: string;
  items: Array<{ name: string; qty: number; price: number; total: number }>;
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: string;
  thanks: string;
}): string => {
  let printBuffer = '';

  // Initialize
  printBuffer += initPrinter();

  // Store info - centered
  printBuffer += align('center') + bold(true) + fontSize(2) + receiptData.storeName + '\n';
  printBuffer += fontSize() + align('left') + receiptData.storeAddress + '\n';
  if (receiptData.storePhone) {
    printBuffer += `Tel: ${receiptData.storePhone}\n`;
  }

  // Divider
  printBuffer += '\n' + '\xAD'.repeat(32) + '\n';

  // Date and receipt number
  printBuffer += align('left') + `Data: ${receiptData.date}\n`;
  printBuffer += `Pgto: ${receiptData.receiptNumber}\n`;

  // Divider
  printBuffer += '\xAD'.repeat(32) + '\n';

  // Items header
  printBuffer += `${'Item'.padEnd(20)} Qtd  Pri  Total\n`;

  // Items
  for (const item of receiptData.items) {
    const line = `${item.name.substring(0, 18).padEnd(18)} ${String(item.qty).padStart(3)} ${item.price.toFixed(2).padStart(5)} ${item.total.toFixed(2).padStart(6)}`;
    printBuffer += line + '\n';
  }

  // Divider
  printBuffer += '\xAD'.repeat(32) + '\n';

  // Totals
  printBuffer += `Subtotal: ${receiptData.subtotal.toFixed(2).padStart(20)}\n`;
  printBuffer += `Desconto: -${receiptData.discount.toFixed(2).padStart(19)}\n`;
  printBuffer += bold(true) + `TOTAL: R$ ${receiptData.total.toFixed(2).padStart(16)}\n`;

  // Payment method
  printBuffer += `\nPagamento: ${receiptData.paymentMethod}\n`;

  // Thanks
  printBuffer += `\n${receiptData.thanks}\n`;

  // Cut and open drawer
  printBuffer += printAndCut(3) + openCashDrawer();

  return printBuffer;
};

export default {
  initPrinter,
  printAndCut,
  align,
  bold,
  fontSize,
  openCashDrawer,
  printReceipt,
  generateReceipt,
};