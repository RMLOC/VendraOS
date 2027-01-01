import React, { useEffect, useState } from 'react';
import { db } from '../lib/db';
import { formatCurrency } from '../utils/formatters';
import { periodStart } from '../utils/salesAnalytics';
import { financialSummary } from '../utils/finance';

export const MonthlyGoal: React.FC<{ storeId: number }> = ({ storeId }) => {
  const [goal, setGoal] = useState(0);
  const [draft, setDraft] = useState('');
  const [revenue, setRevenue] = useState(0);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let active = true;
    try {
      const saved = Number(localStorage.getItem('vendra:monthly-goal:' + storeId) || 0);
      setGoal(Number.isFinite(saved) && saved > 0 ? saved : 0);
      setDraft(saved > 0 ? String(saved) : '');
    } catch { setGoal(0); }
    const start = periodStart('month').getTime();
    Promise.all([
      db.sales.where('store_id').anyOf([storeId, String(storeId) as unknown as number]).toArray(),
      db.service_orders.where('store_id').equals(storeId).toArray(),
    ]).then(([sales,orders]) => {
      if (active) setRevenue(financialSummary(sales,orders,start).revenue);
    }).catch(() => { if (active) setNotice('Não foi possível carregar a receita mensal.'); });
    return () => { active = false; };
  }, [storeId]);
  function save(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(draft.replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) { setNotice('Informe uma meta maior que zero.'); return; }
    try {
      localStorage.setItem('vendra:monthly-goal:' + storeId, String(value));
      setGoal(value); setNotice('Meta salva neste navegador.');
    } catch { setNotice('Não foi possível salvar a meta neste navegador.'); }
  }
  const percent = goal ? revenue / goal * 100 : 0;
  return <section className="bg-card rounded-xl border border-border p-4 mb-6">
    <p className="text-xs uppercase tracking-widest opacity-60">Planejamento</p>
    <h2 className="text-lg font-bold">Meta de faturamento mensal</h2>
    <p className="text-sm opacity-70 mb-3">{formatCurrency(revenue)} realizados{goal ? ' de ' + formatCurrency(goal) : ''}</p>
    {goal > 0 && <><div className="h-3 bg-muted rounded-full overflow-hidden">
      <div className="h-full bg-primary rounded-full" style={{width: Math.min(100, percent) + '%'}} />
    </div><p className="text-sm mt-1">{percent.toFixed(1).replace('.', ',')}% da meta</p></>}
    <form onSubmit={save} className="flex flex-wrap gap-2 mt-3">
      <input aria-label="Meta mensal em reais" className="form-input max-w-xs" type="number" min="0.01" step="0.01"
        placeholder="Meta em R$" value={draft} onChange={e => setDraft(e.target.value)} required />
      <button className="btn btn-primary" type="submit">Salvar meta</button>
    </form>
    {notice && <p role="status" className="text-sm mt-2">{notice}</p>}
  </section>;
};
