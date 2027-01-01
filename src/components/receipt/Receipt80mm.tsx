import React from 'react';

interface ReceiptProps {
  storeName: string;
  storeAddress: string;
  date: string;
  orderId: string;
  items: Array<{ name: string; qty: number; price: number; total: number }>;
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: string;
}

export const Receipt80mm: React.FC<ReceiptProps> = ({
  storeName,
  storeAddress,
  date,
  orderId,
  items,
  subtotal,
  discount,
  total,
  paymentMethod
}) => {
  return (
    <div className="receipt-80mm bg-white text-black p-4 font-mono text-[12px] leading-tight w-[300px] border border-dashed border-gray-300">
      <div className="text-center mb-4">
        <h1 className="text-lg font-bold uppercase">{storeName}</h1>
        <p className="whitespace-pre-line">{storeAddress}</p>
        <div className="border-b border-black border-dashed my-2"></div>
        <p>CUPOM NÃO FISCAL</p>
        <p>DATA: {date}</p>
        <p>PEDIDO: {orderId}</p>
      </div>

      <div className="mb-2">
        <div className="flex justify-between border-b border-black pb-1 mb-1 font-bold">
          <span className="w-[140px]">DESCRIÇÃO</span>
          <span className="w-[30px] text-right">QTD</span>
          <span className="w-[60px] text-right">UN</span>
          <span className="w-[60px] text-right">TOTAL</span>
        </div>
        {items.map((item, idx) => (
          <div key={idx} className="flex justify-between mb-1">
            <span className="w-[140px] truncate">{item.name}</span>
            <span className="w-[30px] text-right">{item.qty}</span>
            <span className="w-[60px] text-right">{item.price.toFixed(2)}</span>
            <span className="w-[60px] text-right">{item.total.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <div className="border-t border-black border-dashed pt-2 flex flex-col gap-1">
        <div className="flex justify-between">
          <span>SUBTOTAL:</span>
          <span>R$ {subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span>DESCONTO:</span>
          <span>R$ {discount.toFixed(2)}</span>
        </div>
        <div className="flex justify-between font-bold text-base border-t border-black pt-1">
          <span>TOTAL:</span>
          <span>R$ {total.toFixed(2)}</span>
        </div>
      </div>

      <div className="mt-4">
        <p>PAGAMENTO: {paymentMethod.toUpperCase()}</p>
      </div>

      <div className="text-center mt-6">
        <p className="mb-2">*** OBRIGADO PELA PREFERÊNCIA ***</p>
        <p className="text-[10px]">Novo PDV - Sitema de Gestão</p>
      </div>

      {/* Estilo para impressão real */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .receipt-80mm, .receipt-80mm * { visibility: visible; }
          .receipt-80mm { position: absolute; left: 0; top: 0; width: 80mm; border: none; }
        }
      `}</style>
    </div>
  );
};

export default Receipt80mm;