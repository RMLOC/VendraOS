import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../lib/db';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency } from '../utils/formatters';
import { MonthlyGoal } from '../components/MonthlyGoal';
import { WorkspaceHeading, WorkspaceIcon, type WorkspaceIconName } from '../components/WorkspaceUI';
import { financialSummary } from '../utils/finance';

export const DashboardPage: React.FC = () => {
  const { store } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ sales: 0, revenue: 0, units: 0, low: 0, days: [] as {label: string; value: number}[] });
  const [error, setError] = useState('');
  useEffect(() => {
    if (store?.id == null) return;
    const id = store.id;
    let active = true;
    async function load() {
      try {
        const start = new Date(); start.setHours(0,0,0,0); start.setDate(start.getDate()-6);
        const [sales, products, inventory, orders] = await Promise.all([
          db.sales.where('store_id').anyOf([id, String(id) as unknown as number])
            .and(s => new Date(s.created_at) >= start || (s.cancelled_at != null && new Date(s.cancelled_at) >= start)).toArray(),
          db.products.where('store_id').equals(id).and(p => p.is_active).toArray(),
          db.inventory.where('store_id').equals(id).toArray(),
          db.service_orders.where('store_id').equals(id).toArray(),
        ]);
        const days = Array.from({length: 7}, (_, i) => {
          const day = new Date(start); day.setDate(day.getDate()+i);
          return {label: day.toLocaleDateString('pt-BR', {weekday:'short'}).replace('.', ''),
            value: financialSummary(sales, orders, new Date(day.getFullYear(),day.getMonth(),day.getDate()).getTime(),
              new Date(day.getFullYear(),day.getMonth(),day.getDate()+1).getTime()).revenue};
        });
        const today = sales.filter(s => s.status === 'completed' && new Date(s.created_at).toDateString() === new Date().toDateString());
        const ids = today.flatMap(s => s.id == null ? [] : [s.id]);
        const items = ids.length ? await db.sale_items.where('sale_id').anyOf(ids).toArray() : [];
        const stock = new Map(inventory.map(i => [i.product_id, i.quantity]));
        if (active) {
          setStats({ sales: today.length, revenue: days[6].value,
            units: items.reduce((a,i) => a+i.quantity,0),
            low: products.filter(p => (stock.get(p.id!) ?? 0) <= p.min_stock).length, days });
          setError('');
        }
      } catch { if (active) setError('Não foi possível atualizar os indicadores.'); }
    }
    void load(); const timer = setInterval(load, 30000);
    return () => { active = false; clearInterval(timer); };
  }, [store?.id]);
  const metrics: {label: string; value: string | number; icon: WorkspaceIconName; tone: string}[] = [
    {label:'Receita de hoje', value:formatCurrency(stats.revenue), icon:'trend', tone:'blue'},
    {label:'Vendas concluídas', value:stats.sales, icon:'sale', tone:'violet'},
    {label:'Unidades vendidas', value:stats.units, icon:'box', tone:'teal'},
    {label:'Estoque crítico', value:stats.low, icon:'box', tone:'amber'},
  ];
  const max = Math.max(1, ...stats.days.map(d => d.value));
  return <div className="workspace-page">
    <WorkspaceHeading eyebrow="Visão geral" title="Painel da loja" description={store?.name || 'Acompanhe sua operação'}>
      <button className="workspace-primary" onClick={() => navigate('/pdv')}><WorkspaceIcon name="plus" size={17}/> Nova venda</button>
    </WorkspaceHeading>
    {error && <p role="alert" className="workspace-alert">{error}</p>}
    <div className="workspace-kpis">{metrics.map(m => <div className="workspace-kpi" key={m.label}>
      <span className={'workspace-icon '+m.tone}><WorkspaceIcon name={m.icon}/></span>
      <p>{m.label}</p><strong>{m.value}</strong>
    </div>)}</div>
    <div className="workspace-dashboard-grid">
      <section className="workspace-panel">
        <div className="workspace-panel-head"><div><h2>Receita da semana</h2><p>Últimos 7 dias</p></div><span className="workspace-chip">Receita</span></div>
        <div className="workspace-chart" aria-label="Receita dos últimos sete dias">
          {stats.days.map((d,i) => <div className="workspace-chart-column" key={i}>
            <span title={formatCurrency(d.value)} className={i===6?'today':''} style={{height: Math.max(3, d.value/max*100)+'%'}}/>
            <small>{d.label}</small>
          </div>)}
        </div>
      </section>
      <section className="workspace-panel">
        <div className="workspace-panel-head"><div><h2>Acesso rápido</h2><p>Continue sua operação</p></div></div>
        {[['/caixa','Caixa','Abertura e fechamento','cash'],['/ordens','Ordens de serviço','Acompanhar atendimentos','order'],['/relatorios','Resultados','Analisar o desempenho','trend']].map(([path,label,sub,icon]) =>
          <button key={path} className="workspace-quick" onClick={() => navigate(path)}>
            <span className="workspace-icon blue"><WorkspaceIcon name={icon as WorkspaceIconName}/></span>
            <span><b>{label}</b><small>{sub}</small></span><span className="workspace-chevron">›</span>
          </button>)}
      </section>
    </div>
    {store?.id != null && <MonthlyGoal storeId={store.id}/>}
  </div>;
};
