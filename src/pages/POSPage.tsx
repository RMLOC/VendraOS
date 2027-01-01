import React, { useState, useEffect, useRef } from 'react';
import { db } from '../lib/db';
import { recordSale } from '../lib/saleOperations';
import { saleTotals } from '../utils/saleMath';
import { parseMoneyInput } from '../utils/moneyInput';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency } from '../utils/formatters';
import { ReceiptPrintPage } from '../components/ReceiptPrintPage';
import { WorkspaceHeading, WorkspaceIcon } from '../components/WorkspaceUI';

interface CartItem {
  id: string;
  product_id?: number;
  name: string;
  sku: string;
  description?: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total: number;
  isFreeSale: boolean;
}

export const POSPage: React.FC = () => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastSale, setLastSale] = useState<any>(null);
  const [showFreeSaleForm, setShowFreeSaleForm] = useState(false);
  const [freeSaleForm, setFreeSaleForm] = useState({ name: '', unit_price: '', quantity: '1' });
  const [freeError, setFreeError] = useState('');
  const nextCartId = useRef(0);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'pix' | 'credit' | 'installment' | 'debit'>('cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [customerName, setCustomerName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const { store, user } = useAuth();

  useEffect(() => {
    loadProducts();
    inputRef.current?.focus();
  }, [store?.id]);

  const loadProducts = async () => {
    if (!store?.id) return;
    const prods = await db.products.where('store_id').equals(store.id).and(p => p.is_active).toArray();
    setProducts(prods);
  };

  const term = search.trim().toLowerCase();
  const foundProduct = term ? products.find(p => p.sku?.toLowerCase() === term || p.barcode?.toLowerCase() === term)
    || products.find(p => p.name.toLowerCase().includes(term)) : undefined;

  const addToCart = () => {
    if (!foundProduct) return;

    const existing = cart.find(i => i.product_id === foundProduct.id && !i.isFreeSale);
    if (existing) {
      updateCartItem(existing.id, existing.quantity + 1);
    } else {
      const newItem: CartItem = {
        id: 'item-' + (++nextCartId.current),
        product_id: foundProduct.id,
        name: foundProduct.name,
        sku: foundProduct.sku,
        quantity: 1,
        unit_price: foundProduct.sale_price,
        discount: 0,
        total: foundProduct.sale_price,
        isFreeSale: false,
      };
      setCart([...cart, newItem]);
    }
    setSearch('');
  };

  const addFreeSaleItem = () => {
    const price = parseMoneyInput(freeSaleForm.unit_price);
    const qty = Number(freeSaleForm.quantity);
    if (!freeSaleForm.name.trim() || price == null || price <= 0 || !Number.isInteger(qty) || qty <= 0) {
      setFreeError('Informe uma descrição, preço válido (ex.: 25,90) e quantidade inteira.'); return;
    }
    setFreeError(''); setCheckoutError('');

    const newItem: CartItem = {
      id: 'item-' + (++nextCartId.current),
      name: freeSaleForm.name.trim(),
      sku: 'LIVRE',
      description: freeSaleForm.name.trim(),
      quantity: qty,
      unit_price: price,
      discount: 0,
      total: price * qty,
      isFreeSale: true,
    };
    setCart([...cart, newItem]);
    setFreeSaleForm({ name: '', unit_price: '', quantity: '1' });
    setShowFreeSaleForm(false);
  };

  const updateCartItem = (id: string, quantity: number) => {
    const item = cart.find(i => i.id === id);
    if (!item) return;

    if (quantity <= 0) {
      setCart(cart.filter(i => i.id !== id));
      return;
    }

    const newTotal = item.unit_price * quantity * (1 - item.discount / 100);
    const updated = cart.map(i => i.id === id ? { ...i, quantity, total: newTotal } : i);
    setCart(updated);
  };

  const removeItem = (id: string) => {
    setCart(cart.filter(i => i.id !== id));
  };

  const totals = saleTotals(cart, discountPercent);
  const handleFinalizeSale = async () => {
    if (submitting.current || !cart.length || store?.id == null) return;
    submitting.current = true; setBusy(true); setCheckoutError('');
    try {
      const received = paymentMethod === 'cash' && paidAmount.trim() ? parseMoneyInput(paidAmount) : undefined;
      if (paymentMethod === 'cash' && paidAmount.trim() && received == null) throw new Error('Informe um valor recebido válido.');
      const sale = await recordSale(store.id, user?.id ?? 0, cart, paymentMethod, discountPercent, customerName, received);
      setLastSale({ ...sale, store_name: store.name, customer_name: customerName || undefined, items: cart,
        change_amount: sale.change_amount ?? 0 });
      setShowReceipt(true); setCart([]); setPaidAmount(''); setCustomerName(''); setDiscountPercent(0);
      void loadProducts();
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Não foi possível finalizar a venda.');
    } finally { submitting.current = false; setBusy(false); }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && search && !foundProduct) {
      // Ignore - product not found
      return;
    }
    if (e.key === 'Enter' && search) {
      addToCart();
      return;
    }
    if (e.key === 'Escape') {
      setSearch('');
      setShowFreeSaleForm(false);
    }
  };

  const { subtotal, globalDiscount: discountAmount, total } = totals;
  const discount = totals.discount - discountAmount;
  const paid = parseMoneyInput(paidAmount) ?? 0;
  const change = Math.max(0, paid - total);

  return (
    <div className="workspace-page workspace-pos">
      {showReceipt && lastSale && (
        <ReceiptPrintPage
          sale={lastSale}
          onClose={() => setShowReceipt(false)}
          store={store}
        />
      )}

      {!showReceipt && (
        <>
          <WorkspaceHeading eyebrow="Frente de caixa" title="Nova venda" description="Busque produtos e finalize o atendimento.">
              <button
                onClick={() => { setShowFreeSaleForm(!showFreeSaleForm); setFreeError(''); }}
                className="workspace-secondary"
              >
                <WorkspaceIcon name="plus" size={17}/> Venda livre
              </button>
          </WorkspaceHeading>

          {/* Busca rápida */}
          <div className="workspace-search mb-4">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Digite nome, SKU ou código de barras..."
                className="flex-1 p-4 rounded-lg bg-card border border-input text-lg focus:ring-2 focus:ring-primary outline-none"
                autoFocus
              />
              {search && (
                <button onClick={addToCart} className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-bold">
                  Adicionar
                </button>
              )}
            </div>
            {foundProduct && (
              <div className="mt-2 p-3 bg-muted rounded-lg border">
                <div className="font-medium">{foundProduct.name}</div>
                <div className="text-sm opacity-60">SKU: {foundProduct.sku} • {formatCurrency(foundProduct.sale_price)}</div>
              </div>
            )}
          </div>

          {/* Form venda livre */}
          {showFreeSaleForm && (
            <form className="mb-4 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl"
              onSubmit={e => { e.preventDefault(); addFreeSaleItem(); }}>
              <h3 className="font-bold mb-3 text-amber-600">Venda Livre (sem estoque)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={freeSaleForm.name}
                  onChange={e => setFreeSaleForm({ ...freeSaleForm, name: e.target.value })}
                  placeholder="Descrição"
                  className="p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                />
                <input
                  type="text"
                  inputMode="decimal"
                  value={freeSaleForm.unit_price}
                  onChange={e => setFreeSaleForm({ ...freeSaleForm, unit_price: e.target.value })}
                  placeholder="Preço (R$)"
                  className="p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                />
                <input
                  type="number"
                  value={freeSaleForm.quantity}
                  onChange={e => setFreeSaleForm({ ...freeSaleForm, quantity: e.target.value })}
                  placeholder="Qtd"
                  className="p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                  min="1"
                />
              </div>
              {freeError && <p role="alert" className="text-sm text-destructive mt-2">{freeError}</p>}
              <button
                type="submit"
                className="mt-3 px-4 py-2 bg-amber-500 text-white rounded-lg font-bold hover:opacity-90 disabled:opacity-50"
              >
                Adicionar Venda Livre
              </button>
            </form>
          )}

          <div className="workspace-pos-grid">
            {/* Carrinho */}
            <div className="workspace-cart">
              <div className="workspace-panel-head"><div><h2>Carrinho</h2><p>{cart.length} linhas na venda</p></div></div>
              {cart.length === 0 ? (
                <div className="workspace-empty">
                  <WorkspaceIcon name="sale" size={30}/>
                  <p>Carrinho vazio. Digite para adicionar produtos.</p>
                </div>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="p-3 text-left">Item</th>
                      <th className="p-3 text-center">Qtd</th>
                      <th className="p-3 text-right">Preço</th>
                      <th className="p-3 text-center">Desc%</th>
                      <th className="p-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map(item => (
                      <tr key={item.id} className="border-b border-border/40">
                        <td className="p-3">
                          <div className="font-medium text-sm flex items-center gap-2">
                            {item.name}
                            {item.isFreeSale && <span className="text-xs bg-amber-500/20 text-amber-600 px-2 py-0.5 rounded-full">LIVRE</span>}
                          </div>
                          <div className="text-xs opacity-60">{item.sku}</div>
                        </td>
                        <td className="p-3 text-center">
                          <button onClick={() => updateCartItem(item.id, item.quantity - 1)} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">-</button>
                          <span className="mx-2">{item.quantity}</span>
                          <button onClick={() => updateCartItem(item.id, item.quantity + 1)} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">+</button>
                        </td>
                        <td className="p-3 text-right font-medium">{formatCurrency(item.unit_price)}</td>
                        <td className="p-3 text-center">
                          <input
                            type="number"
                            value={item.discount}
                            onChange={e => {
                              const disc = parseFloat(e.target.value) || 0;
                              const newTotal = item.unit_price * item.quantity * (1 - disc / 100);
                              setCart(cart.map(i => i.id === item.id ? { ...i, discount: disc, total: newTotal } : i));
                            }}
                            className="w-16 p-1 text-center rounded bg-background border border-input text-sm"
                            min="0"
                            max="100"
                          />
                        </td>
                        <td className="p-3 text-right">
                          <button onClick={() => removeItem(item.id)} className="text-destructive hover:bg-destructive/10 p-1 rounded">✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Totais e Pagamento */}
            <div className="workspace-checkout">
              <div className="bg-card rounded-lg border border-border p-4">
                <div className="flex justify-between mb-2">
                  <span className="opacity-60">Subtotal:</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-destructive mb-2">
                    <span className="opacity-60">Descontos:</span>
                    <span>- {formatCurrency(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center mb-2">
                  <span className="opacity-60">Desconto global:</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={discountPercent}
                      aria-label="Desconto global em percentual"
                      onChange={e => setDiscountPercent(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))}
                      className="w-16 p-1 text-center rounded bg-background border border-input text-sm"
                      min="0"
                      max="100"
                    />
                    <span className="text-sm opacity-60">%</span>
                  </div>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-destructive mb-2">
                    <span className="opacity-60">Valor:</span>
                    <span>- {formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="border-t border-border pt-2 flex justify-between items-end">
                  <span className="text-lg font-bold">TOTAL:</span>
                  <span className="text-3xl font-black text-primary">{formatCurrency(total)}</span>
                </div>
              </div>

              <div className="bg-card rounded-lg border border-border p-4 flex-1">
                <h3 className="font-bold mb-3 text-sm uppercase opacity-60">Cliente</h3>
                <input
                  type="text"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  placeholder="Nome do cliente (opcional)"
                  className="w-full p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary mb-4"
                />

                <h3 className="font-bold mb-3 text-sm uppercase opacity-60">Pagamento</h3>
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <button
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-3 rounded border transition ${paymentMethod === 'cash' ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}
                  >
                    Dinheiro
                  </button>
                  <button
                    onClick={() => setPaymentMethod('pix')}
                    className={`p-3 rounded border transition ${paymentMethod === 'pix' ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}
                  >
                    PIX
                  </button>
                  <button
                    onClick={() => setPaymentMethod('credit')}
                    className={`p-3 rounded border transition ${paymentMethod === 'credit' ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}
                  >
                    Crédito
                  </button>
                  <button
                    onClick={() => setPaymentMethod('installment')}
                    className={`p-3 rounded border transition ${paymentMethod === 'installment' ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}
                  >
                    Parcelado
                  </button>
                </div>

                {paymentMethod === 'cash' && (
                  <div className="mb-4">
                    <label className="text-xs opacity-60 uppercase">Recebido (R$)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={paidAmount}
                      onChange={e => setPaidAmount(e.target.value)}
                      placeholder="0,00"
                      className="w-full p-3 mt-1 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary text-xl font-bold"
                    />
                    {paid > 0 && (
                      <div className="mt-2 flex justify-between text-lg font-bold text-emerald-600">
                        <span>Troco:</span>
                        <span>{formatCurrency(change)}</span>
                      </div>
                    )}
                  </div>
                )}

                {checkoutError && <p role="alert" className="workspace-alert">{checkoutError}</p>}
                <button
                  disabled={cart.length === 0 || busy}
                  onClick={handleFinalizeSale}
                  className="w-full py-4 bg-primary text-primary-foreground rounded-lg font-bold text-lg shadow-lg hover:scale-[1.01] transition disabled:opacity-50 disabled:grayscale"
                >
                  {busy ? 'Finalizando...' : 'Finalizar venda'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default POSPage;
