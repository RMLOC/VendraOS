import React, { useEffect, useState } from 'react';
import { db } from '../lib/db';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency } from '../utils/formatters';
import { periodBounds, summarizeSales, type ReportPeriod } from '../utils/salesAnalytics';
import { financialSummary } from '../utils/finance';

const paymentNames: Record<string, string> = {
  cash: 'Dinheiro', pix: 'Pix', credit: 'Crédito', debit: 'Débito', installment: 'Parcelado',
};

export const ReportsPage: React.FC = () => {
  const { store } = useAuth();
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [report, setReport] = useState<ReturnType<typeof summarizeSales> | null>(null);
  const [error, setError] = useState('');
  const [finance,setFinance] = useState<ReturnType<typeof financialSummary> | null>(null);

  useEffect(() => {
    let cancelled = false;
    setReport(null);
    setError('');
    if (!store?.id) return;
    const storeId = store.id;
    const [start,end] = periodBounds(period);
    async function load() {
      try {
        const [movements, products, orders] = await Promise.all([
          db.sales.where('store_id').anyOf([storeId, String(storeId) as unknown as number])
            .and(s => { const created = new Date(s.created_at).getTime(); const cancelled = s.cancelled_at ? new Date(s.cancelled_at).getTime() : 0;
              return (created >= start && created < end) || (cancelled >= start && cancelled < end); }).toArray(),
          db.products.where('store_id').equals(storeId).toArray(),
          db.service_orders.where('store_id').equals(storeId).toArray(),
        ]);
        const sales = movements.filter(s => s.status === 'completed' && new Date(s.created_at).getTime() >= start && new Date(s.created_at).getTime() < end);
        const ids = sales.flatMap(s => s.id == null ? [] : [s.id]);
        const items = ids.length ? await db.sale_items.where('sale_id').anyOf(ids).toArray() : [];
        if (!cancelled) { setReport(summarizeSales(sales, items, products)); setFinance(financialSummary(movements,orders,start,end)); }
      } catch {
        if (!cancelled) setError('Não foi possível carregar o relatório. Tente selecionar o período novamente.');
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [store?.id, period]);

  return <div className="p-4 md:p-6 h-full overflow-y-auto bg-background text-foreground">
    <header className="flex flex-wrap gap-3 justify-between items-center mb-6">
      <div><p className="text-xs uppercase tracking-widest opacity-60">Gestão comercial</p>
        <h1 className="text-2xl font-bold">Resultados da loja</h1>
        <p className="text-sm opacity-70">Acompanhe vendas concluídas e produtos com maior saída.</p></div>
      <select aria-label="Período do relatório" value={period}
        onChange={e => setPeriod(e.target.value as ReportPeriod)}
        className="p-2 rounded-lg bg-card border border-input">
        <option value="today">Hoje</option><option value="week">Esta semana</option>
        <option value="month">Este mês</option><option value="year">Este ano</option>
      </select>
    </header>
    {error ? <p role="alert">{error}</p> : !report ? <p role="status">Carregando resultados...</p> : <>
      {finance && <section className="bg-card border border-border rounded-xl p-4 mb-5">
        <h2 className="font-bold text-lg mb-2">Faturamento após estornos</h2>
        <p className="text-xs opacity-60 mb-3">Vendas e ordens reconhecidas no período, incluindo estornos na data em que ocorreram.</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Metric label="Total" value={formatCurrency(finance.revenue)}/>
          <Metric label="Vendas" value={formatCurrency(finance.saleRevenue)}/>
          <Metric label="Ordens de serviço" value={formatCurrency(finance.orderRevenue)}/>
          <Metric label="Recebimentos" value={formatCurrency(finance.received)}/>
        </div>
      </section>}
      <p className="text-sm opacity-70 mb-3">Indicadores das vendas concluídas no período e ainda válidas.</p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <Metric label="Valor das vendas válidas" value={formatCurrency(report.revenue)} />
        <Metric label="Vendas concluídas" value={String(report.count)} />
        <Metric label="Ticket médio" value={formatCurrency(report.average)} />
        <Metric label="Unidades vendidas" value={report.units.toLocaleString('pt-BR')} />
      </div>
      <section className="bg-card border border-border rounded-xl p-4 mb-5">
        <h2 className="font-bold text-lg mb-3">Vendas válidas por pagamento</h2>
        {Object.entries(report.methods).length === 0 && <p className="text-sm opacity-60">Nenhuma venda neste período.</p>}
        {Object.entries(report.methods).sort((a,b) => b[1]-a[1]).map(([method, amount]) =>
          <div key={method} className="mb-3">
            <div className="flex justify-between text-sm mb-1"><span>{paymentNames[method] || method}</span><b>{formatCurrency(amount)}</b></div>
            <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary"
              style={{ width: (report.revenue > 0 ? amount / report.revenue * 100 : 0) + '%' }} /></div>
          </div>)}
      </section>
      <section className="bg-card border border-border rounded-xl p-4 overflow-x-auto">
        <h2 className="font-bold text-lg">Mais vendidos</h2>
        <p className="text-xs opacity-60 mb-3">Valores dos itens antes de eventuais descontos gerais da venda.</p>
        <div className="table-scroll"><table className="w-full text-sm"><thead><tr className="text-left border-b border-border">
          <th className="py-2">Produto</th><th className="text-right">Unidades</th><th className="text-right">Valor dos itens</th>
        </tr></thead><tbody>
          {report.ranking.slice(0, 10).map((row, i) => <tr key={i} className="border-b border-border/40">
            <td className="py-2">{row.name}</td><td className="text-right">{row.quantity}</td>
            <td className="text-right">{formatCurrency(row.revenue)}</td>
          </tr>)}
          {!report.ranking.length && <tr><td colSpan={3} className="py-4 opacity-60">Nenhum item neste período.</td></tr>}
        </tbody></table></div>
      </section>
    </>}
  </div>;
};

const Metric: React.FC<{label: string; value: string}> = ({ label, value }) =>
  <div className="bg-card border border-border rounded-xl p-4">
    <p className="text-xs uppercase tracking-widest opacity-60">{label}</p>
    <p className="text-xl lg:text-2xl font-bold mt-1">{value}</p>
  </div>;
