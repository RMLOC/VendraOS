import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../lib/db';
import { useAuth } from '../hooks/useAuth';
import type { Sale, ServiceOrder } from '../types';
import { financialSummary, financialEvents, orderRevenue } from '../utils/finance';
import { periodBounds, type ReportPeriod } from '../utils/salesAnalytics';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { WorkspaceHeading } from '../components/WorkspaceUI';

export const FinancePage: React.FC = () => {
  const {store} = useAuth();
  const navigate = useNavigate();
  const [period,setPeriod] = useState<ReportPeriod>('month');
  const [data,setData] = useState<{sales:Sale[]; orders:ServiceOrder[]} | null>(null);
  const [error,setError] = useState('');
  useEffect(() => {
    if (store?.id == null) return;
    let active = true; const id = store.id;
    Promise.all([
      db.sales.where('store_id').anyOf([id,String(id) as unknown as number]).toArray(),
      db.service_orders.where('store_id').equals(id).toArray(),
    ]).then(([sales,orders]) => { if(active) {setData({sales,orders});setError('');} })
      .catch(() => { if(active) setError('Não foi possível carregar o financeiro.'); });
    return () => { active = false; };
  }, [store?.id]);
  const [start,end] = periodBounds(period);
  const summary = data && financialSummary(data.sales,data.orders,start,end);
  const rows = data ? financialEvents(data.sales,data.orders).filter(e=>e.kind==='revenue' && new Date(e.at).getTime()>=start && new Date(e.at).getTime()<end)
    .sort((a,b)=>new Date(b.at).getTime()-new Date(a.at).getTime()) : [];
  return <div className="workspace-page">
    <WorkspaceHeading eyebrow="Gestão financeira" title="Financeiro" description="Faturamento reconhecido, recebimentos e valores a receber.">
      <select className="cash-field" aria-label="Período financeiro" value={period} onChange={e=>setPeriod(e.target.value as ReportPeriod)}>
        <option value="today">Hoje</option><option value="week">Esta semana</option><option value="month">Este mês</option><option value="year">Este ano</option>
      </select>
    </WorkspaceHeading>
    {error ? <p role="alert" className="workspace-alert">{error}</p> : !summary ? <p>Carregando...</p> : <>
      <div className="workspace-kpis">
        {[['Faturamento no período',summary.revenue],['Vendas no período',summary.saleRevenue],
          ['Receita de OS no período',summary.orderRevenue],['A receber · total atual',summary.outstanding]].map(([label,value]) =>
          <div className="workspace-kpi" key={label}><p>{label}</p><strong>{formatCurrency(Number(value))}</strong></div>)}
      </div>
      <section className="workspace-panel mb-4"><div className="workspace-panel-head"><div><h2>Recebimentos no período</h2>
        <p>Considera a data do pagamento da OS e a data da venda.</p></div></div>
        <strong className="text-2xl">{formatCurrency(summary.received)}</strong>
      </section>
      <section className="workspace-panel">
        <div className="workspace-panel-head"><div><h2>Lançamentos de faturamento</h2><p>Ordens entram na conclusão. O recebimento não soma receita novamente.</p></div></div>
        {rows.length ? rows.map((r,i)=><div className="cash-row" key={i}>
          <span><b>{r.source==='sale'?'Venda':'OS'} #{r.id}</b> · {formatDateTime(r.at)} · {r.amount<0?'Estorno':'Faturamento'}</span>
          <span><b>{formatCurrency(r.amount)}</b> <button className="finance-link" onClick={()=>navigate(r.source==='sale'?'/vendas':'/ordens')}>Abrir</button></span>
        </div>) : <p className="text-sm opacity-60">Nenhum lançamento no período.</p>}
      </section>
      {data?.orders.some(o=>o.status==='completed' && !orderRevenue(o)) &&
        <p className="workspace-alert mt-4">Há ordens concluídas antigas sem valor final. Edite essas ordens para incluí-las no faturamento.</p>}
    </>}
  </div>;
};
