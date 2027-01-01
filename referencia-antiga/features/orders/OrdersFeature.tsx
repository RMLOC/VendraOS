import React, { useState, useEffect } from 'react';
import { db } from '../../lib/db';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export interface ServiceOrder {
  id?: number;
  tenant_id: string;
  store_id: string;
  customer_id?: string;
  product_sku: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  notes: string;
  created_by: string;
  created_at: string;
  completed_at?: string;
}

const statusColors = {
  pending: 'bg-blue-500/15 text-blue-600',
  in_progress: 'bg-amber-500/15 text-amber-600',
  completed: 'bg-emerald-500/15 text-emerald-600',
  cancelled: 'bg-red-500/15 text-red-600',
};

const priorityColors = {
  low: 'bg-gray-500/15 text-gray-600',
  medium: 'bg-blue-500/15 text-blue-600',
  high: 'bg-amber-500/15 text-amber-600',
  urgent: 'bg-red-500/15 text-red-600',
};

const priorityLabels: Record<typeof priorityColors, Record<string, string>> = {
  low: { low: 'Baixa', medium: 'Média', high: 'Alta', urgent: 'Urgente' },
  medium: { low: 'Baixa', medium: 'Média', high: 'Alta', urgent: 'Urgente' },
  high: { low: 'Baixa', medium: 'Média', high: 'Alta', urgent: 'Urgente' },
  urgent: { low: 'Baixa', medium: 'Média', high: 'Alta', urgent: 'Urgente' },
};

const statusLabels: Record<typeof statusColors, Record<string, string>> = {
  pending: { pending: 'Pendente', in_progress: 'Em Progresso', completed: 'Concluída', cancelled: 'Cancelada' },
  in_progress: { pending: 'Pendente', in_progress: 'Em Progresso', completed: 'Concluída', cancelled: 'Cancelada' },
  completed: { pending: 'Pendente', in_progress: 'Em Progresso', completed: 'Concluída', cancelled: 'Cancelada' },
  cancelled: { pending: 'Pendente', in_progress: 'Em Progresso', completed: 'Concluída', cancelled: 'Cancelada' },
};

export const OrdersFeature: React.FC = () => {
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingOrder, setEditingOrder] = useState<ServiceOrder | null>(null);
  const [filterStatus, setFilterStatus] = useState<typeof statusColors extends Record<'pending' | 'in_progress' | 'completed' | 'cancelled', string> ? keyof typeof statusColors : 'pending'>('pending');
  const [form, setForm] = useState<Omit<ServiceOrder, 'id' | 'created_at' | 'completed_at'>>({
    tenant_id: 'default-tenant',
    store_id: 'store-01',
    customer_id: undefined,
    product_sku: '',
    description: '',
    quantity: 1,
    unit_price: 0,
    total: 0,
    status: 'pending',
    priority: 'medium',
    notes: '',
    created_by: 'user-01',
  });

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    const all = await db.collection('__temp__').none(); // Placeholder - will implement when collection exists
    // For now, load from a potential orders table if it exists
    try {
      const data = await (db as any).service_orders?.orderBy('created_at')?.reverse()?.toArray() || [];
      setOrders(data);
    } catch {
      setOrders([]);
    }
  };

  const handleOpenForm = (order?: ServiceOrder) => {
    if (order) {
      setEditingOrder(order);
      setForm({
        tenant_id: order.tenant_id,
        store_id: order.store_id,
        customer_id: order.customer_id,
        product_sku: order.product_sku,
        description: order.description,
        quantity: order.quantity,
        unit_price: order.unit_price,
        total: order.total,
        status: order.status,
        priority: order.priority,
        notes: order.notes,
        created_by: order.created_by,
      });
    } else {
      setEditingOrder(null);
      setForm({
        tenant_id: 'default-tenant',
        store_id: 'store-01',
        customer_id: undefined,
        product_sku: '',
        description: '',
        quantity: 1,
        unit_price: 0,
        total: 0,
        status: 'pending',
        priority: 'medium',
        notes: '',
        created_by: 'user-01',
      });
    }
    setShowForm(true);
  };

  const handleSave = async () => {
    const total = form.quantity * form.unit_price;
    const order: ServiceOrder = {
      ...form,
      total,
      created_at: new Date().toISOString(),
    };

    try {
      if (editingOrder?.id) {
        await (db as any).service_orders?.update(editingOrder.id, order);
      } else {
        await (db as any).service_orders?.add(order);
      }
      loadOrders();
      setShowForm(false);
    } catch (error) {
      console.error('Erro ao salvar ordem:', error);
    }
  };

  const handleDelete = async (order: ServiceOrder) => {
    if (!window.confirm(`Excluir ordem #${order.id}?`)) return;
    try {
      await (db as any).service_orders?.delete(order.id!);
      loadOrders();
    } catch (error) {
      console.error('Erro ao excluir ordem:', error);
    }
  };

  const handleStatusChange = async (order: ServiceOrder, newStatus: ServiceOrder['status']) => {
    try {
      await (db as any).service_orders?.update(order.id!, {
        status: newStatus,
        ...(newStatus === 'completed' && { completed_at: new Date().toISOString() }),
      });
      loadOrders();
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
    }
  };

  const filteredOrders = orders.filter(o => o.status === filterStatus);
  const pendingCount = orders.filter(o => o.status === 'pending').length;
  const inProgressCount = orders.filter(o => o.status === 'in_progress').length;
  const completedCount = orders.filter(o => o.status === 'completed').length;

  return (
    <div className="p-4 h-full bg-background text-foreground overflow-y-auto">
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Ordens de Serviço</h1>
          <p className="text-sm opacity-60">{orders.length} ordens no total • {pendingCount} pendentes</p>
        </div>
        <button
          onClick={() => handleOpenForm()}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition"
        >
          + Nova Ordem
        </button>
      </header>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-card rounded-xl border border-border p-4 text-center">
          <p className="text-xs opacity-60">Pendentes</p>
          <p className="text-2xl font-bold text-amber-600">{pendingCount}</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4 text-center">
          <p className="text-xs opacity-60">Em Progresso</p>
          <p className="text-2xl font-bold text-blue-600">{inProgressCount}</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4 text-center">
          <p className="text-xs opacity-60">Concluídas</p>
          <p className="text-2xl font-bold text-emerald-600">{completedCount}</p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto">
        {((['pending', 'in_progress', 'completed', 'cancelled'] as const)).map(status => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              filterStatus === status
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground hover:bg-muted/50'
            }`}
          >
            {statusLabels.pending[status]}
          </button>
        ))}
      </div>

      {/* Orders list */}
      {filteredOrders.length === 0 ? (
        <div className="bg-card rounded-xl border border-border p-8 text-center opacity-60">
          <p>Nenhuma ordem encontrada.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map(order => (
            <div key={order.id} className="bg-card rounded-xl border border-border p-4">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold">#{order.id} - {order.description}</h3>
                <div className="flex gap-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${priorityColors[order.priority]}`}>
                    {priorityLabels.low[order.priority]}
                  </span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}>
                    {statusLabels.pending[order.status]}
                  </span>
                </div>
              </div>
              <p className="text-sm opacity-70 mb-3">{order.product_sku}</p>
              <div className="flex justify-between items-center text-sm mb-3">
                <span>{order.quantity} x {formatCurrency(order.unit_price)} = {formatCurrency(order.total)}</span>
                <span>Prioridade: {priorityLabels.low[order.priority]}</span>
              </div>
              {order.notes && (
                <p className="text-xs opacity-60 mb-3">Obs: {order.notes}</p>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => handleStatusChange(order, 'in_progress')}
                  disabled={order.status === 'in_progress'}
                  className="px-3 py-1 rounded border border-border text-xs hover:bg-muted transition"
                >
                  Progresso
                </button>
                <button
                  onClick={() => handleStatusChange(order, 'completed')}
                  disabled={order.status === 'completed'}
                  className="px-3 py-1 rounded border border-border text-xs hover:bg-muted transition"
                >
                  Concluir
                </button>
                <button
                  onClick={() => handleOpenForm(order)}
                  className="px-3 py-1 rounded border border-border text-xs hover:bg-muted transition"
                >
                  Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-card rounded-xl border border-border p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4">{editingOrder ? 'Editar Ordem' : 'Nova Ordem'}</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">SKU do Produto</label>
                <input
                  value={form.product_sku}
                  onChange={e => setForm({ ...form, product_sku: e.target.value })}
                  className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary font-mono"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">Descrição</label>
                <input
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs uppercase tracking-widest opacity-60">Quantidade</label>
                  <input
                    type="number"
                    value={form.quantity}
                    onChange={e => setForm({ ...form, quantity: parseInt(e.target.value) || 1 })}
                    className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest opacity-60">Preço Unitário</label>
                  <input
                    type="number"
                    value={form.unit_price}
                    onChange={e => setForm({ ...form, unit_price: parseFloat(e.target.value) || 0 })}
                    className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">Prioridade</label>
                <select
                  value={form.priority}
                  onChange={e => setForm({ ...form, priority: e.target.value as typeof form.priority })}
                  className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="low">Baixa</option>
                  <option value="medium">Média</option>
                  <option value="high">Alta</option>
                  <option value="urgent">Urgente</option>
                </select>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">Observações</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm({ ...form, notes: e.target.value })}
                  className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                  rows={3}
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6 justify-end">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-md border border-border hover:bg-muted"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium hover:opacity-90"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdersFeature;