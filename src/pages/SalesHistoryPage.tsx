import { ThermalPreview, SaleTicket } from '../components/ThermalPreview';
import { cancelSale } from '../lib/saleOperations';
import React, { useState, useEffect } from 'react';
import { db } from '../lib/db';
import type { Sale, SaleItem } from '../types';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export const SalesHistoryPage: React.FC = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [search, setSearch] = useState('');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [showDetail, setShowDetail] = useState(false);
  const [showPrint, setShowPrint] = useState(false);
  const { store, user } = useAuth();

  useEffect(() => {
    loadSales();
  }, [store?.id, search]);

  const loadSales = async () => {
    if (!store?.id) return;
    const query = db.sales.where('store_id').anyOf([store.id, String(store.id) as unknown as number]);
    const all = await query.toArray();
    const filtered = all.filter(s =>
      String(s.id).includes(search) ||
      String(s.customer_id ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (s.customer_name || '').toLowerCase().includes(search.toLowerCase())
    );
    setSales(filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
  };

  const handleView = async (sale: Sale) => {
    const items = await db.sale_items.where('sale_id').equals(sale.id!).toArray();
    setSaleItems(items);
    setSelectedSale(sale);
    setShowDetail(true);
  };

  const handleCancelSale = async (sale: Sale) => {
    if (store?.id == null || sale.status !== 'completed') return;
    const storeId = store.id;
    if (!window.confirm(`Cancelar venda #${sale.id}? O estoque será retornado.`)) return;

    try {
      await cancelSale(storeId, user?.id ?? 0, sale.id!);

      setShowDetail(false);
      loadSales();
      alert('Venda cancelada com sucesso. Estoque retornado.');
    } catch (error) {
      console.error('Erro ao cancelar venda:', error);
      alert(error instanceof Error ? error.message : 'Erro ao cancelar venda');
    }
  };

  const handleExportCSV = () => {
    const lines = ['ID;Data;Cliente;Subtotal;Desconto;Total;Status;Pagamento'];
    const cell = (value: unknown) => '"' + String(value ?? '').replace(/"/g, '""') + '"';
    sales.forEach(s => {
      lines.push([s.id, formatDateTime(s.created_at), s.customer_name || s.customer_id || '',
        s.subtotal.toFixed(2), s.discount.toFixed(2), s.total.toFixed(2), s.status, s.payment_method || ''].map(cell).join(';'));
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vendas_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalRevenue = sales.filter(s => s.status === 'completed').reduce((sum, s) => sum + s.total, 0);

  return (
    <div className="p-4 h-full bg-background text-foreground overflow-y-auto">
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Histórico de Vendas</h1>
          <p className="text-sm opacity-60">{sales.length} vendas • {formatCurrency(totalRevenue)} em receita</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-emerald-500/10 text-emerald-600 rounded-lg font-medium hover:bg-emerald-500/20 transition"
          >
            Exportar CSV
          </button>
        </div>
      </header>

      <div className="mb-4">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por ID ou cliente..."
          className="w-full p-3 rounded-lg bg-card border border-input outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="table-scroll"><table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="p-3 text-left font-semibold">ID</th>
              <th className="p-3 text-left font-semibold">Data</th>
              <th className="p-3 text-right font-semibold">Subtotal</th>
              <th className="p-3 text-right font-semibold">Total</th>
              <th className="p-3 text-center font-semibold">Status</th>
              <th className="p-3 text-right font-semibold">Ações</th>
            </tr>
          </thead>
          <tbody>
            {sales.length === 0 ? (
              <tr><td colSpan={6} className="p-10 text-center opacity-50">Nenhuma venda encontrada</td></tr>
            ) : (
              sales.map(sale => (
                <tr key={sale.id} className="border-b border-border/40 hover:bg-muted/20">
                  <td className="p-3 font-mono">#{sale.id}</td>
                  <td className="p-3 opacity-70">{formatDateTime(sale.created_at)}</td>
                  <td className="p-3 text-right">{formatCurrency(sale.subtotal)}</td>
                  <td className="p-3 text-right font-bold">{formatCurrency(sale.total)}</td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      sale.status === 'completed' ? 'bg-emerald-500/15 text-emerald-600' :
                      sale.status === 'cancelled' ? 'bg-red-500/15 text-red-600' :
                      'bg-amber-500/15 text-amber-600'
                    }`}>
                      {sale.status === 'completed' ? 'Concluída' : sale.status === 'cancelled' ? 'Cancelada' : 'Pendente'}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2">
                    <button
                      onClick={() => handleView(sale)}
                      className="px-3 py-1 rounded border border-border text-xs hover:bg-muted transition"
                    >
                      Ver
                    </button>
                    {sale.status === 'completed' && (
                      <button
                        onClick={() => handleCancelSale(sale)}
                        className="px-3 py-1 rounded border border-red-500/30 text-red-600 text-xs hover:bg-red-500/10 transition"
                      >
                        Cancelar
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table></div>
      </div>

      {/* Modal de detalhes */}
      {showDetail && selectedSale && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowDetail(false)}>
          <div className="bg-card rounded-xl border border-border p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4">Venda #{selectedSale.id}</h2>
            <button onClick={() => setShowPrint(true)} className="workspace-secondary mb-4">Prévia de impressão</button>
            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between"><span className="opacity-60">Data:</span><span>{formatDateTime(selectedSale.created_at)}</span></div>
              <div className="flex justify-between"><span className="opacity-60">Pagamento:</span><span>{selectedSale.payment_method || 'N/A'}</span></div>
              <div className="flex justify-between"><span className="opacity-60">Status:</span><span className={selectedSale.status === 'completed' ? 'text-emerald-600' : 'text-red-600'}>{selectedSale.status}</span></div>
            </div>

            <div className="border-t border-border pt-4 mb-4">
              <h3 className="font-bold mb-2">Itens</h3>
              <div className="table-scroll"><table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border opacity-60">
                    <th className="pb-2 text-left">Item</th>
                    <th className="pb-2 text-center">Qtd</th>
                    <th className="pb-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {saleItems.map(item => (
                    <tr key={item.id} className="border-b border-border/40">
                      <td className="py-2">{item.description || `Produto #${item.product_id}`}</td>
                      <td className="py-2 text-center">{item.quantity}</td>
                      <td className="py-2 text-right">{formatCurrency(item.total || item.quantity * item.unit_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </div>

            <div className="border-t border-border pt-4 space-y-2">
              <div className="flex justify-between"><span className="opacity-60">Subtotal:</span><span>{formatCurrency(selectedSale.subtotal)}</span></div>
              <div className="flex justify-between"><span className="opacity-60">Desconto:</span><span className="text-destructive">- {formatCurrency(selectedSale.discount)}</span></div>
              <div className="flex justify-between text-xl font-bold"><span>TOTAL:</span><span className="text-primary">{formatCurrency(selectedSale.total)}</span></div>
            </div>

            {selectedSale.change_amount && selectedSale.change_amount > 0 && (
              <div className="mt-4 p-3 bg-emerald-500/10 rounded-lg flex justify-between">
                <span className="text-emerald-600 font-bold">Troco:</span>
                <span className="text-emerald-600 font-bold">{formatCurrency(selectedSale.change_amount)}</span>
              </div>
            )}

            <div className="flex gap-3 mt-6 justify-end">
              <button onClick={() => setShowDetail(false)} className="px-4 py-2 rounded-md border border-border hover:bg-muted">Fechar</button>
              {selectedSale.status === 'completed' && (
                <button onClick={() => handleCancelSale(selectedSale)} className="px-4 py-2 bg-destructive text-white rounded-md font-medium hover:opacity-90">
                  Cancelar Venda
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {showPrint && selectedSale && <ThermalPreview title="Comprovante de venda" onClose={() => setShowPrint(false)}>
        <SaleTicket store={store?.name} storeId={store?.id} sale={{...selectedSale, items:saleItems}}/>
      </ThermalPreview>}
    </div>
  );
};

export default SalesHistoryPage;
