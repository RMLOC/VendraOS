import { closeOnBackdrop } from '../utils/closeOnBackdrop';
import { WorkspaceHeading, WorkspaceIcon } from '../components/WorkspaceUI';
import React, { useState, useEffect } from 'react';
import { ThermalPreview, OrderTicket } from '../components/ThermalPreview';
import { db } from '../lib/db';
import type { Sale, ServiceOrder } from '../types';
import { changeOrderStatus, receiveOrder, refundOrder } from '../lib/orderFinance';
import { deliveryState } from '../utils/operationInsights';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency } from '../utils/formatters';

const Icon = ({ path }: { path: string }) => (
  <svg className="w-[18px] h-[18px] stroke-current fill-none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
    <path d={path} />
  </svg>
);

const ICONS = {
  doc: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
  box: 'm12 3 9 5-9 5-9-5 9-5Zm-9 5v8l9 5 9-5V8m-9 5v8',
  info: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 11v5m0-9v.2',
};

const TIPS = [
  'Informe o cliente e o equipamento claramente.',
  'Registre os acessórios recebidos para evitar divergências.',
  'O orçamento e a previsão podem ser atualizados após o diagnóstico.',
];

const emptyForm = {
  customer_name: '',
  phone: '',
  equipment: '',
  serial_number: '',
  accessories: '',
  entry_state: '',
  reported_problem: '',
  diagnosis: '',
  service_provided: '',
  budget: '',
  estimated_delivery: '',
  notes: '',
};

export const OrdersPage: React.FC = () => {
  const [printOrder, setPrintOrder] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [step, setStep] = useState(0);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [listError, setListError] = useState('');
  const [financeAction, setFinanceAction] = useState<{order: ServiceOrder; kind: 'complete' | 'receive'} | null>(null);
  const [finalAmount, setFinalAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<NonNullable<Sale['payment_method']>>('pix');
  const [financeError, setFinanceError] = useState('');
  const [editingOrder, setEditingOrder] = useState<any>(null);
  const [form, setForm] = useState(emptyForm);
  const { store } = useAuth();

  useEffect(() => { loadOrders(); }, [store?.id]);

  const loadOrders = async () => {
    if (!store?.id) return;
    const list = await db.service_orders.where('store_id').equals(store.id).toArray();
    setOrders(list.reverse());
  };

  const filtered = orders.filter(o =>
    (o.equipment || '').toLowerCase().includes(search.toLowerCase()) ||
    (o.customer_name || '').toLowerCase().includes(search.toLowerCase()) ||
    String(o.id).includes(search)
  );

  const openForm = (order?: any) => {
    setStep(0);
    setFormError('');
    if (order) {
      setEditingOrder(order);
      setForm({
        customer_name: order.customer_name || '',
        phone: order.phone || '',
        equipment: order.equipment || '',
        serial_number: order.serial_number || '',
        accessories: order.accessories || '',
        entry_state: order.entry_state || '',
        reported_problem: order.reported_problem || '',
        diagnosis: order.diagnosis || '',
        service_provided: order.service_provided || '',
        budget: order.budget ? String(order.budget) : '',
        estimated_delivery: order.estimated_delivery || '',
        notes: order.notes || '',
      });
    } else {
      setEditingOrder(null);
      setForm(emptyForm);
    }
    setShowForm(true);
  };

  const handleSave = async () => {
    if (store?.id == null || saving) return;
    if (!form.customer_name.trim() || !form.equipment.trim() || !form.reported_problem.trim()) {
      setStep(!form.customer_name.trim() || !form.equipment.trim() ? 0 : 1);
      setFormError('Preencha os campos obrigatórios indicados com *.');
      return;
    }
    if (form.budget && (!Number.isFinite(Number(form.budget)) || Number(form.budget) < 0)) {
      setStep(1); setFormError('Informe um orçamento válido.'); return;
    }
    setFormError('');

    const budgetVal = parseFloat(form.budget.replace(',', '.')) || 0;
    if (editingOrder?.status === 'completed' && editingOrder.budget > 0 && budgetVal !== editingOrder.budget) {
      setStep(1); setFormError('Reabra a ordem antes de alterar o valor contabilizado.'); return;
    }
    if (editingOrder?.paid_at && budgetVal !== (editingOrder.budget || 0)) {
      setStep(1); setFormError('Estorne o recebimento antes de alterar o valor.'); return;
    }

    const data = {
      store_id: store.id,
      customer_name: form.customer_name,
      phone: form.phone || undefined,
      equipment: form.equipment,
      serial_number: form.serial_number || undefined,
      accessories: form.accessories || undefined,
      entry_state: form.entry_state,
      reported_problem: form.reported_problem,
      diagnosis: form.diagnosis || undefined,
      service_provided: form.service_provided || undefined,
      budget: budgetVal,
      estimated_delivery: form.estimated_delivery || undefined,
      notes: form.notes || '',
      status: (editingOrder?.status || 'pending') as ServiceOrder['status'],
      created_at: editingOrder ? editingOrder.created_at : new Date().toISOString(),
    };

    setSaving(true);
    try {
      if (editingOrder?.id) await db.service_orders.update(editingOrder.id, data);
      else await db.service_orders.add(data);
      await loadOrders();
      setShowForm(false);
    } catch { setFormError('Não foi possível salvar a ordem. Tente novamente.'); }
    finally { setSaving(false); }
  };

  const handleStatusChange = async (order: ServiceOrder, status: ServiceOrder['status']) => {
    if (store?.id == null || order.id == null) return;
    if (status === 'completed') {
      setFinalAmount(order.budget ? String(order.budget) : '');
      setFinanceError(''); setFinanceAction({order, kind:'complete'}); return;
    }
    try { await changeOrderStatus(store.id, order.id, status); setListError(''); await loadOrders(); }
    catch (error) { setListError(error instanceof Error ? error.message : 'Não foi possível atualizar o status.'); }
  };
  const submitFinance = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!financeAction || store?.id == null || financeAction.order.id == null || saving) return;
    setSaving(true); setFinanceError('');
    try {
      if (financeAction.kind === 'complete') {
        const amount = Number(finalAmount.replace(',', '.'));
        if (!Number.isFinite(amount) || amount <= 0) throw new Error('Informe o valor final da ordem.');
        await changeOrderStatus(store.id, financeAction.order.id, 'completed', amount);
      } else await receiveOrder(store.id, financeAction.order.id, paymentMethod);
      setFinanceAction(null); await loadOrders();
    } catch (error) { setFinanceError(error instanceof Error ? error.message : 'Não foi possível registrar.'); }
    finally { setSaving(false); }
  };
  const handleRefund = async (order: ServiceOrder) => {
    if (store?.id == null || order.id == null || !confirm('Estornar o recebimento desta ordem?')) return;
    try { await refundOrder(store.id, order.id); setListError(''); await loadOrders(); }
    catch (error) { setListError(error instanceof Error ? error.message : 'Não foi possível estornar.'); }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed': return { label: 'Concluída', cls: 'bg-emerald-500/15 text-emerald-600' };
      case 'in_progress': return { label: 'Em andamento', cls: 'bg-blue-500/15 text-blue-600' };
      case 'cancelled': return { label: 'Cancelada', cls: 'bg-red-500/15 text-red-600' };
      default: return { label: 'Pendente', cls: 'bg-amber-500/15 text-amber-600' };
    }
  };

  const overdue = orders.filter(o => deliveryState(o) === 'overdue').length;
  const dueToday = orders.filter(o => deliveryState(o) === 'today').length;
  const visible = filtered.filter(o => statusFilter === 'all' || o.status === statusFilter ||
    (['overdue','today'].includes(statusFilter) && deliveryState(o) === statusFilter));
  return (
    <div className="workspace-page">
      <WorkspaceHeading eyebrow="Assistência técnica" title="Ordens de serviço" description="Acompanhe cada atendimento, do recebimento à entrega.">
        <button className="workspace-primary" onClick={() => openForm()}><WorkspaceIcon name="plus" size={18}/> Nova ordem</button>
      </WorkspaceHeading>
      <div className="order-metrics">
        {([['all','Total de ordens'],['pending','Pendentes'],['in_progress','Em andamento'],['completed','Concluídas']] as const).map(([key,label]) =>
          <button key={key} onClick={() => setStatusFilter(key)} className={'order-metric ' + (statusFilter === key ? 'selected' : '')}>
            <span>{label}</span><strong>{key === 'all' ? orders.length : orders.filter(o => o.status === key).length}</strong>
          </button>)}
      </div>
      <div className="order-deadlines">
        <button onClick={() => setStatusFilter(statusFilter === 'overdue' ? 'all' : 'overdue')} className={statusFilter === 'overdue' ? 'active' : ''}>
          <b>{overdue}</b> Entregas atrasadas
        </button>
        <button onClick={() => setStatusFilter(statusFilter === 'today' ? 'all' : 'today')} className={statusFilter === 'today' ? 'active' : ''}>
          <b>{dueToday}</b> Entregas de hoje
        </button>
      </div>
      <section className="workspace-panel order-list">
        {listError && <p role="alert" className="workspace-alert">{listError}</p>}
        <div className="workspace-panel-head"><div><h2>Atendimentos</h2><p>Consulte e atualize as ordens da loja.</p></div></div>
        <div className="order-filters">
          <input aria-label="Buscar ordens" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar cliente, equipamento ou número" />
          <select aria-label="Filtrar por status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="all">Todos os status</option><option value="pending">Pendentes</option>
            <option value="in_progress">Em andamento</option><option value="completed">Concluídas</option><option value="cancelled">Canceladas</option>
            <option value="overdue">Entregas atrasadas</option><option value="today">Entregas de hoje</option>
          </select>
        </div>
        <div className="order-cards">
          {visible.length === 0 && <div className="workspace-empty"><WorkspaceIcon name="order" size={28}/><b>Nenhuma ordem encontrada</b><span>Altere os filtros ou crie uma nova ordem.</span></div>}
          {visible.map(o => {
            const badge = getStatusBadge(o.status);
            return <article className="order-card" key={o.id}>
              <div className="order-card-top"><span className="order-number">OS #{o.id}</span>
                <select aria-label={'Status da ordem ' + o.id} value={o.status} className={'order-status ' + badge.cls}
                  onChange={e => handleStatusChange(o, e.target.value as ServiceOrder['status'])}>
                  <option value="pending">Pendente</option><option value="in_progress">Em andamento</option>
                  <option value="completed">Concluída</option><option value="cancelled">Cancelada</option>
                </select>
              </div>
              <h3>{o.customer_name || 'Cliente não informado'}</h3>
              <p className="order-equipment">{o.equipment || 'Equipamento não informado'}</p>
              {o.reported_problem && <p className="order-problem">{o.reported_problem}</p>}
              {o.estimated_delivery && <p className={'order-due ' + deliveryState(o)}>
                Entrega {o.estimated_delivery.slice(0,10).split('-').reverse().join('/')}
                {deliveryState(o) === 'overdue' ? ' · Atrasada' : deliveryState(o) === 'today' ? ' · Hoje' : ''}
              </p>}
              <div className="order-card-bottom"><div><small>Orçamento</small><b>{o.budget ? formatCurrency(Number(o.budget)) : 'A definir'}</b></div>
                <div className="order-card-actions"><button onClick={() => setPrintOrder(o)}>Imprimir</button><button className="edit" onClick={() => openForm(o)}>Editar</button></div>
              </div>
              {o.status === 'completed' && <div className="order-payment">
                <span>{o.paid_at ? 'Recebida' : 'A receber'}</span>
                <button onClick={() => {
                  if (o.paid_at) void handleRefund(o);
                  else { setPaymentMethod('pix'); setFinanceError(''); setFinanceAction({order:o, kind:'receive'}); }
                }}>{o.paid_at ? 'Estornar' : 'Registrar recebimento'}</button>
              </div>}
            </article>;
          })}
        </div>
      </section>
      {financeAction && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={closeOnBackdrop(() => { if (!saving) setFinanceAction(null); })}>
        <form className="workspace-panel finance-dialog" onSubmit={submitFinance}>
          <h2>{financeAction.kind === 'complete' ? 'Concluir ordem' : 'Registrar recebimento'} · OS #{financeAction.order.id}</h2>
          {financeAction.kind === 'complete' ? <>
            <p>O valor final será lançado no faturamento na data da conclusão.</p>
            <label>Valor final (R$)<input className="cash-field" inputMode="decimal" value={finalAmount} onChange={e => setFinalAmount(e.target.value)} required/></label>
          </> : <>
            <p>Valor a receber · {formatCurrency(Number(financeAction.order.budget || 0))}</p>
            <label>Forma de pagamento<select className="cash-field" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as typeof paymentMethod)}>
              <option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="credit">Crédito</option>
              <option value="debit">Débito</option><option value="installment">Parcelado</option>
            </select></label>
          </>}
          {financeError && <p role="alert" className="workspace-alert">{financeError}</p>}
          <div className="order-card-actions"><button type="button" onClick={() => setFinanceAction(null)}>Cancelar</button>
            <button className="workspace-primary" disabled={saving} type="submit">Confirmar</button></div>
        </form>
      </div>}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={closeOnBackdrop(() => setShowForm(false))}>
          <div className="order-dialog bg-card rounded-xl border border-border w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-border">
              <p className="workspace-eyebrow">Atendimento técnico</p>
              <h2 className="text-2xl font-bold">{editingOrder ? 'Editar ordem de serviço' : 'Nova ordem de serviço'}</h2>
              <p className="text-sm text-muted-foreground">Preencha as etapas do atendimento. Campos opcionais podem ficar vazios.</p>
              <nav className="order-steps" aria-label="Etapas da ordem">
                {['Atendimento','Serviço','Observações'].map((label,i) => <button key={label} type="button"
                  aria-current={step === i ? 'step' : undefined} className={step === i ? 'active' : ''}
                  onClick={() => { setStep(i); setFormError(''); }}><span>{i+1}</span>{label}</button>)}
              </nav>
            </div>

            <div className="p-6 space-y-6">
              <section hidden={step !== 0}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center"><Icon path={ICONS.doc} /></div>
                  <div>
                    <h3 className="font-semibold text-sm">Atendimento</h3>
                    <p className="text-xs text-muted-foreground">Identificação da ordem e do equipamento.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Cliente *</label>
                    <input value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} placeholder="Nome do cliente" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Telefone</label>
                    <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="(00) 00000-0000" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary font-mono text-xs" />
                  </div>
                  <div className="field sm:col-span-2">
                    <label className="text-xs font-semibold text-muted-foreground">Equipamento / Modelo *</label>
                    <input value={form.equipment} onChange={e => setForm({ ...form, equipment: e.target.value })} placeholder="Ex.: Notebook Dell / iPhone 13" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Número de série</label>
                    <input value={form.serial_number} onChange={e => setForm({ ...form, serial_number: e.target.value })} placeholder="Se disponível" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary font-mono text-xs" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Estado de entrada</label>
                    <select value={form.entry_state} onChange={e => setForm({ ...form, entry_state: e.target.value })} className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary">
                      <option value="">Selecione, se necessário</option>
                      <option value="Bom estado">Bom estado</option>
                      <option value="Marcas de uso">Marcas de uso</option>
                      <option value="Danificado">Danificado</option>
                      <option value="Não informado">Não informado</option>
                    </select>
                  </div>
                  <div className="field sm:col-span-2">
                    <label className="text-xs font-semibold text-muted-foreground">Acessórios recebidos</label>
                    <input value={form.accessories} onChange={e => setForm({ ...form, accessories: e.target.value })} placeholder="Ex.: Carregador, capa, cartão SD" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                </div>
              </section>

              <section hidden={step !== 1}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center"><Icon path={ICONS.box} /></div>
                  <div>
                    <h3 className="font-semibold text-sm">Serviço e orçamento</h3>
                    <p className="text-xs text-muted-foreground">Descreva o problema e o trabalho previsto.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="field sm:col-span-2">
                    <label className="text-xs font-semibold text-muted-foreground">Problema relatado *</label>
                    <textarea value={form.reported_problem} onChange={e => setForm({ ...form, reported_problem: e.target.value })} placeholder="Descreva o problema informado" rows={2} className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary resize-y" />
                  </div>
                  <div className="field sm:col-span-2">
                    <label className="text-xs font-semibold text-muted-foreground">Diagnóstico</label>
                    <textarea value={form.diagnosis} onChange={e => setForm({ ...form, diagnosis: e.target.value })} placeholder="Resultado da avaliação técnica" rows={2} className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary resize-y" />
                  </div>
                  <div className="field sm:col-span-2">
                    <label className="text-xs font-semibold text-muted-foreground">Serviço previsto / executado</label>
                    <textarea value={form.service_provided} onChange={e => setForm({ ...form, service_provided: e.target.value })} placeholder="Descreva o serviço" rows={2} className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary resize-y" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Orçamento (R$)</label>
                    <input type="number" step="0.01" value={form.budget} onChange={e => setForm({ ...form, budget: e.target.value })} placeholder="0,00" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Previsão de entrega</label>
                    <input type="date" value={form.estimated_delivery} onChange={e => setForm({ ...form, estimated_delivery: e.target.value })} className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                </div>
              </section>

              <section hidden={step !== 2}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center"><Icon path={ICONS.doc} /></div>
                  <div>
                    <h3 className="font-semibold text-sm">Observações</h3>
                    <p className="text-xs text-muted-foreground">Informações adicionais opcionais.</p>
                  </div>
                </div>
                <div className="field">
                  <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Condições ou detalhes do atendimento" rows={2} className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary resize-y" />
                </div>
              </section>
            </div>

            <div className="flex gap-3 justify-end p-4 border-t border-border bg-muted/20">
              {formError && <p role="alert" className="text-sm text-destructive w-full">{formError}</p>}
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-md border border-border hover:bg-muted transition">Cancelar</button>
              <button onClick={() => setPrintOrder({ ...form, id: editingOrder?.id })} className="px-4 py-2 rounded-md border border-border hover:bg-muted transition">Prévia de impressão</button>
              {step < 2 && <button onClick={() => { setStep(step+1); setFormError(''); }} className="workspace-secondary">Próxima etapa</button>}
              <button disabled={saving} onClick={handleSave} className="workspace-primary">{saving ? 'Salvando...' : 'Salvar ordem'}</button>
            </div>
          </div>
        </div>
      )}
      {printOrder && <ThermalPreview title="Ordem de serviço" onClose={() => setPrintOrder(null)}>
        <OrderTicket order={printOrder} store={store?.name} storeId={store?.id}/>
      </ThermalPreview>}
    </div>
  );
};
