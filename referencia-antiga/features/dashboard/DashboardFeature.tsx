import React, { useState, useEffect } from 'react';
import { db } from '../../lib/db';
import { formatCurrency, formatDate } from '../../utils/formatters';

interface DashboardStats {
  totalSalesToday: number;
  totalRevenue: number;
  totalItems: number;
  pendingSync: number;
  lowStockCount: number;
  openRegister: boolean;
  lastSale?: string;
  topProducts: { name: string; quantity: number; revenue: number }[];
}

export const DashboardFeature: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalSalesToday: 0,
    totalRevenue: 0,
    totalItems: 0,
    pendingSync: 0,
    lowStockCount: 0,
    openRegister: false,
  });
  const [loading, setLoading] = useState(true);

  const loadStats = async () => {
    setLoading(true);

    try {
      // Vendas de hoje
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0).toISOString();
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59).toISOString();

      const todaySales = await db.sales
        .where('created_at')
        .between(startOfDay, endOfDay, false, true)
        .toArray();

      const totalItems = todaySales.reduce((sum, s) => sum + (s.subtotal || 0), 0);
      const totalRevenue = todaySales.reduce((sum, s) => sum + s.total, 0);

      // Pendentes de sync
      const pendingSync = await db.sales.where('sync_status').equals('pending').count();

      // Produtos com estoque crítico
      const products = await db.products.toArray();
      const inventory = await db.inventory.toArray();

      const lowStockCount = products.filter(p => {
        const inv = inventory.find(i => i.product_id === p.id);
        return !inv || inv.quantity <= (p.min_stock || 0);
      }).length;

      // Caixa aberto?
      const openRegister = !!(await db.cash_registers.where('status').equals('open').first());

      // Última venda
      const lastSale = await db.sales.orderBy('created_at').reverse().first();

      // Top produtos (últimas 7 dias)
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const weekSales = await db.sales.where('created_at').above(weekAgo).toArray();

      const weekSaleIds = weekSales.map(s => s.id);
      const weekItems = await db.sale_items.bulkGet(weekSaleIds.map(id => id as number));

      const productSales: Record<number, { name: string; quantity: number; revenue: number }> = {};

      for (let i = 0; i < weekSaleIds.length; i++) {
        const saleId = weekSaleIds[i];
        const items = await db.sale_items.where('sale_id').equals(saleId).toArray();

        for (const item of items) {
          const product = await db.products.get(item.product_id);
          if (product) {
            if (!productSales[product.id!]) {
              productSales[product.id!] = { name: product.name, quantity: 0, revenue: 0 };
            }
            productSales[product.id!].quantity += item.quantity;
            productSales[product.id!].revenue += item.quantity * item.unit_price;
          }
        }
      }

      const topProducts = Object.entries(productSales)
        .map(([id, data]) => data)
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5);

      setStats({
        totalSalesToday: todaySales.length,
        totalRevenue,
        totalItems,
        pendingSync,
        lowStockCount,
        openRegister,
        lastSale: lastSale?.created_at,
        topProducts,
      });
    } catch (error) {
      console.error('Erro ao carregar stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
    const interval = setInterval(loadStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatMoney = (value: number) => `R$ ${value.toFixed(2)}`;

  return (
    <div className="p-4 h-full bg-background text-foreground overflow-y-auto">
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm opacity-60">Atualizado: {new Date().toLocaleTimeString('pt-BR')} </p>
        </div>
      </header>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-card rounded-xl border border-border p-4 animate-pulse">
              <div className="h-4 bg-muted rounded mb-2"></div>
              <div className="h-8 bg-muted rounded"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Vendas Hoje */}
          <div className="bg-card rounded-xl border border-border p-4">
            <p className="text-xs uppercase tracking-widest opacity-60 mb-1">Vendas (hoje)</p>
            <p className="text-2xl font-bold">{stats.totalSalesToday}</p>
          </div>

          {/* Receita */}
          <div className="bg-card rounded-xl border border-border p-4">
            <p className="text-xs uppercase tracking-widest opacity-60 mb-1">Receita (hoje)</p>
            <p className="text-2xl font-bold text-emerald-600">{formatMoney(stats.totalRevenue)}</p>
          </div>

          {/* Itens vendidos */}
          <div className="bg-card rounded-xl border border-border p-4">
            <p className="text-xs uppercase tracking-widest opacity-60 mb-1">Itens vendidos</p>
            <p className="text-2xl font-bold">{stats.totalItems.toLocaleString('pt-BR')}</p>
          </div>

          {/* Estoque crítico */}
          <div className="bg-card rounded-xl border border-border p-4">
            <p className="text-xs uppercase tracking-widest opacity-60 mb-1">Estoque crítico</p>
            <p className="text-2xl font-bold text-amber-600">{stats.lowStockCount}</p>
          </div>
        </div>
      )}

      {/* Status geral */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="bg-card rounded-xl border border-border p-4 lg:col-span-2">
          <h2 className="text-lg font-bold mb-4">Resumo do Dia</h2>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-xs opacity-60">Pendentes Sync</p>
              <p className="text-xl font-bold">{stats.pendingSync}</p>
            </div>
            <div className="border-l border-r border-border px-4">
              <p className="text-xs opacity-60">Última Venda</p>
              <p className="font-medium">
                {stats.lastSale ? new Date(stats.lastSale).toLocaleString('pt-BR') : 'Nenhuma'}
              </p>
            </div>
            <div>
              <p className="text-xs opacity-60">Caixa</p>
              <p className={`font-bold ${stats.openRegister ? 'text-emerald-600' : 'text-destructive'}`}>
                {stats.openRegister ? 'Aberto' : 'Fechado'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-4">
          <h2 className="text-lg font-bold mb-4">Ações Rápidas</h2>
          <div className="space-y-2">
            <button
              onClick={() => window.location.hash = '#/caixa'}
              className="w-full px-3 py-2 rounded-md bg-emerald-500/10 text-emerald-600 font-medium hover:bg-emerald-500/20 transition text-sm"
            >
              Abrir Caixa
            </button>
            <button
              onClick={() => window.location.hash = '#/estoque'}
              className="w-full px-3 py-2 rounded-md bg-blue-500/10 text-blue-600 font-medium hover:bg-blue-500/20 transition text-sm"
            >
              Gerenciar Estoque
            </button>
            <button
              onClick={() => {}}
              className="w-full px-3 py-2 rounded-md bg-purple-500/10 text-purple-600 font-medium hover:bg-purple-500/20 transition text-sm"
            >
              Sincronizar
            </button>
          </div>
        </div>
      </div>

      {/* Top Produtos */}
      <div className="bg-card rounded-xl border border-border p-4">
        <h2 className="text-lg font-bold mb-4">Produtos Mais Vendidos (7 dias)</h2>
        {stats.topProducts.length === 0 ? (
          <p className="opacity-60 text-sm">Nenhuma venda registrada.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left opacity-60">
                <th className="py-2 font-medium">Produto</th>
                <th className="py-2 font-medium text-right">Unidades</th>
                <th className="py-2 font-medium text-right">Receita</th>
              </tr>
            </thead>
            <tbody>
              {stats.topProducts.map((p, i) => (
                <tr key={i} className="border-b border-border/40">
                  <td className="py-2">{p.name}</td>
                  <td className="py-2 text-right">{p.quantity}</td>
                  <td className="py-2 text-right text-emerald-600 font-medium">{formatMoney(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default DashboardFeature;