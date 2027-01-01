import React from 'react';
import { db } from '../../lib/db';
import { useCartStore } from '../../store/cartStore';
import { useAuth } from '../../hooks/useAuth';

export const POSFeature: React.FC = () => {
  const { items, addItem, removeItem, clearCart, getTotal, getSubtotal, getTotalDiscount } = useCartStore();
  const { store, user } = useAuth();

  const handleFinalizeSale = async () => {
    if (items.length === 0 || !store || !user) return;

    try {
      const saleId = await db.transaction('rw', [db.sales, db.sale_items, db.inventory, db.audit_logs], async () => {
        // 1. Create Sale (store_id is now a number)
        const sale = {
          store_id: store.id!,
          cashier_id: user.id!,
          subtotal: getSubtotal(),
          discount: getTotalDiscount(),
          total: getTotal(),
          status: 'completed' as const,
          created_at: new Date().toISOString(),
          sync_status: 'pending' as const
        };

        const id = await db.sales.add(sale);

        // 2. Add Sale Items & Update Inventory
        for (const item of items) {
          const saleItem = {
            sale_id: id as number,
            product_id: parseInt(item.product_id),
            quantity: item.quantity,
            unit_price: item.unit_price,
            discount: item.discount
          };
          await db.sale_items.add(saleItem);

          // Update stock (only for this store)
          const inv = await db.inventory
            .where('[store_id, product_id]')
            .equals([store.id, parseInt(item.product_id)])
            .first();

          if (inv) {
            await db.inventory.update(inv.id!, {
              quantity: inv.quantity - item.quantity,
              last_movement_at: new Date().toISOString()
            });
          }
        }

        // 3. Log the sale
        await db.audit_logs.add({
          store_id: store.id!,
          user_id: user.id!,
          action: 'create_sale',
          table: 'sales',
          record_id: String(id),
          created_at: new Date().toISOString()
        });

        return id;
      });

      clearCart();
      alert('Venda finalizada com sucesso!');

    } catch (error) {
      console.error('Erro ao finalizar venda:', error);
      alert('Erro ao processar venda offline.');
    }
  };

  return (
    <div className="p-4 flex flex-col h-full bg-background text-foreground">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">PDV - Balcão Rápido</h1>
        <div className="text-sm opacity-70">Shift+F2: Buscar | Esc: Cancelar</div>
      </header>

      <div className="grid grid-cols-12 gap-4 flex-1 overflow-hidden">
        {/* Lado Esquerdo: Carrinho */}
        <div className="col-span-8 flex flex-col bg-card rounded-lg border border-border overflow-hidden">
          <div className="p-4 border-b border-border bg-muted/50">
            <input
              type="text"
              placeholder="Digite nome, SKU ou Código de Barras (F2)..."
              className="w-full p-3 rounded-md bg-background border border-input focus:ring-2 focus:ring-primary outline-none"
              autoFocus
            />
          </div>

          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-muted/90 backdrop-blur z-10">
                <tr className="border-b border-border">
                  <th className="p-3 font-semibold">Item</th>
                  <th className="p-3 font-semibold">Qtd</th>
                  <th className="p-3 font-semibold">Preço</th>
                  <th className="p-3 font-semibold">Desc</th>
                  <th className="p-3 font-semibold text-right">Total</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center opacity-50">Carrinho vazio. Inicie uma venda.</td>
                  </tr>
                ) : (
                  items.map(item => (
                    <tr key={item.id} className="border-b border-border hover:bg-muted/30">
                      <td className="p-3">
                        <div className="font-medium">{item.name}</div>
                        <div className="text-xs opacity-60">SKU: {item.sku}</div>
                      </td>
                      <td className="p-3">{item.quantity}</td>
                      <td className="p-3">R$ {item.unit_price.toFixed(2)}</td>
                      <td className="p-3">{item.discount}%</td>
                      <td className="p-3 text-right font-medium">R$ {item.total.toFixed(2)}</td>
                      <td className="p-3 text-right">
                        <button onClick={() => removeItem(item.product_id)} className="text-destructive hover:bg-destructive/10 p-1 rounded">
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Lado Direito: Totais e Pagamento */}
        <div className="col-span-4 flex flex-col gap-4">
          <div className="bg-card rounded-lg border border-border p-4 flex flex-col gap-2">
            <div className="flex justify-between">
              <span className="opacity-70">Subtotal:</span>
              <span>R$ {getSubtotal().toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-destructive">
              <span className="opacity-70">Descontos:</span>
              <span>- R$ {getTotalDiscount().toFixed(2)}</span>
            </div>
            <div className="border-t border-border mt-2 pt-2 flex justify-between items-end">
              <span className="text-lg font-bold">TOTAL:</span>
              <span className="text-4xl font-black text-primary">R$ {getTotal().toFixed(2)}</span>
            </div>
          </div>

          <div className="bg-card rounded-lg border border-border p-4 flex-1">
            <h3 className="font-bold mb-4 uppercase text-xs opacity-60 tracking-widest">Pagamento</h3>
            <div className="grid grid-cols-2 gap-2">
              <button className="p-3 rounded border border-border bg-muted hover:bg-primary hover:text-primary-foreground transition-all flex flex-col items-center">
                <span className="text-xs">Dinheiro</span>
                <span className="text-lg font-bold">F4</span>
              </button>
              <button className="p-3 rounded border border-border bg-muted hover:bg-primary hover:text-primary-foreground transition-all flex flex-col items-center">
                <span className="text-xs">Cartão PIX</span>
                <span className="text-lg font-bold">F8</span>
              </button>
              <button className="p-3 rounded border border-border bg-muted hover:bg-primary hover:text-primary-foreground transition-all flex flex-col items-center">
                <span className="text-xs">Crédito</span>
                <span className="text-lg font-bold">F9</span>
              </button>
              <button className="p-3 rounded border border-border bg-muted hover:bg-primary hover:text-primary-foreground transition-all flex flex-col items-center">
                <span className="text-xs">Prazo</span>
                <span className="text-lg font-bold">F10</span>
              </button>
            </div>

            <button
              disabled={items.length === 0}
              onClick={handleFinalizeSale}
              className="w-full mt-6 py-6 bg-primary text-primary-foreground rounded-lg font-black text-2xl uppercase shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:grayscale"
            >
              Finalizar Venda
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default POSFeature;