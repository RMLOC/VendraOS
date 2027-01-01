import React, { useState, useEffect } from 'react';
import { db } from '../../lib/db';
import { useAuth } from '../../hooks/useAuth';

interface Product {
  id?: number;
  store_id: number;
  sku: string;
  name: string;
  barcode?: string;
  category?: string;
  cost_price: number;
  sale_price: number;
  min_stock: number;
  is_active: boolean;
  created_at: string;
}

interface Inventory {
  id?: number;
  store_id: number;
  product_id: number;
  quantity: number;
  reserved: number;
  last_movement_at: string;
}

const emptyForm = {
  sku: '',
  name: '',
  barcode: '',
  category: '',
  cost_price: '',
  sale_price: '',
  min_stock: '',
  initial_stock: '',
};

export const InventoryFeature: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [stock, setStock] = useState<Record<number, Inventory>>({});
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const { store } = useAuth();

  const load = async () => {
    if (!store) return;

    const prods = await db.products
      .where('store_id').equals(store.id as number)
      .orderBy('name')
      .toArray();

    const invs = await db.inventory
      .where('store_id').equals(store.id as number)
      .toArray();

    const map: Record<number, Inventory> = {};
    invs.forEach(i => { if (i.product_id) map[i.product_id] = i; });

    setProducts(prods);
    setStock(map);
  };

  useEffect(() => { load(); }, [store?.id]);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase()) ||
    (p.barcode || '').includes(search)
  );

  const openNew = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (p: Product) => {
    const inv = stock[p.id!];
    setForm({
      sku: p.sku,
      name: p.name,
      barcode: p.barcode || '',
      category: p.category || '',
      cost_price: String(p.cost_price),
      sale_price: String(p.sale_price),
      min_stock: String(p.min_stock),
      initial_stock: inv ? String(inv.quantity) : '0',
    });
    setEditingId(p.id!);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.sku.trim() || !form.name.trim()) {
      alert('SKU e Nome são obrigatórios');
      return;
    }

    if (!store) return;

    const cost = parseFloat(form.cost_price.replace(',', '.')) || 0;
    const sale = parseFloat(form.sale_price.replace(',', '.')) || 0;
    const min = parseInt(form.min_stock) || 0;
    const qty = parseInt(form.initial_stock) || 0;

    const product: Product = {
      store_id: store.id!,
      sku: form.sku.trim(),
      name: form.name.trim(),
      barcode: form.barcode.trim() || undefined,
      category: form.category.trim() || undefined,
      cost_price: cost,
      sale_price: sale,
      min_stock: min,
      is_active: true,
      created_at: new Date().toISOString(),
    };

    let productId = editingId;

    await db.transaction('rw', [db.products, db.inventory], async () => {
      if (editingId) {
        await db.products.update(editingId, product);
      } else {
        productId = (await db.products.add(product)) as number;
      }

      const existing = await db.inventory
        .where('[store_id, product_id]')
        .equals([store.id, productId!])
        .first();

      if (existing) {
        await db.inventory.update(existing.id!, { quantity: qty, last_movement_at: new Date().toISOString() });
      } else {
        await db.inventory.add({
          store_id: store.id!,
          product_id: productId!,
          quantity: qty,
          reserved: 0,
          last_movement_at: new Date().toISOString(),
        });
      }
    });

    setShowForm(false);
    load();
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Desativar "${p.name}"?`)) return;
    await db.products.update(p.id!, { is_active: false });
    load();
  };

  const stockStatus = (p: Product) => {
    const inv = stock[p.id!];
    const qty = inv?.quantity ?? 0;
    if (qty <= 0) return { label: 'Sem estoque', cls: 'bg-red-500/15 text-red-600' };
    if (qty <= p.min_stock) return { label: 'Estoque crítico', cls: 'bg-amber-500/15 text-amber-600' };
    return { label: `${qty} un.`, cls: 'bg-emerald-500/15 text-emerald-600' };
  };

  const criticalCount = products.filter(p => (stock[p.id!]?.quantity ?? 0) <= p.min_stock).length;

  if (!store) {
    return <div className="p-4">Carregando...</div>;
  }

  return (
    <div className="p-4 h-full bg-background text-foreground overflow-y-auto">
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Estoque</h1>
          <p className="text-sm opacity-60">{products.length} produtos • {criticalCount} em estoque crítico</p>
        </div>
        <button
          onClick={openNew}
          className="px-5 py-3 bg-primary text-primary-foreground rounded-lg font-bold hover:opacity-90 transition"
        >
          + Novo Produto
        </button>
      </header>

      <input
        type="text"
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Buscar por nome, SKU ou código de barras..."
        className="w-full p-3 mb-4 rounded-lg bg-card border border-input outline-none focus:ring-2 focus:ring-primary"
      />

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left">
              <th className="p-3 font-semibold">SKU</th>
              <th className="p-3 font-semibold">Produto</th>
              <th className="p-3 font-semibold">Categoria</th>
              <th className="p-3 font-semibold text-right">Custo</th>
              <th className="p-3 font-semibold text-right">Venda</th>
              <th className="p-3 font-semibold text-right">Margem</th>
              <th className="p-3 font-semibold text-center">Situação</th>
              <th className="p-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-10 text-center opacity-50">
                  Nenhum produto encontrado. Cadastre o primeiro produto!
                </td>
              </tr>
            ) : (
              filtered.map(p => {
                const margin = p.sale_price > 0 ? ((p.sale_price - p.cost_price) / p.sale_price * 100) : 0;
                const st = stockStatus(p);
                return (
                  <tr key={p.id} className={`border-b border-border/40 hover:bg-muted/20 ${!p.is_active && 'opacity-40'}`}>
                    <td className="p-3 font-mono text-xs">{p.sku}</td>
                    <td className="p-3 font-medium">{p.name}</td>
                    <td className="p-3 opacity-70">{p.category || '—'}</td>
                    <td className="p-3 text-right">R$ {p.cost_price.toFixed(2)}</td>
                    <td className="p-3 text-right font-medium">R$ {p.sale_price.toFixed(2)}</td>
                    <td className={`p-3 text-right ${margin < 15 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {margin.toFixed(0)}%
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${st.cls}`}>{st.label}</span>
                    </td>
                    <td className="p-3 text-right space-x-1">
                      <button onClick={() => openEdit(p)} className="px-3 py-1 rounded border border-border hover:bg-muted text-xs">Editar</button>
                      {p.is_active && (
                        <button onClick={() => handleDelete(p)} className="px-3 py-1 rounded border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs">Desativar</button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* FORM MODAL */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-card rounded-xl border border-border p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-6">{editingId ? 'Editar Produto' : 'Novo Produto'}</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">SKU *</label>
                <input value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary font-mono" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">Código de barras</label>
                <input value={form.barcode} onChange={e => setForm({ ...form, barcode: e.target.value })} className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary font-mono" />
              </div>
              <div className="col-span-2">
                <label className="text-xs uppercase tracking-widest opacity-60">Nome *</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">Categoria</label>
                <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">Estoque mínimo</label>
                <input type="number" value={form.min_stock} onChange={e => setForm({ ...form, min_stock: e.target.value })} className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">Preço de custo (R$)</label>
                <input type="text" inputMode="decimal" value={form.cost_price} onChange={e => setForm({ ...form, cost_price: e.target.value })} className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">Preço de venda (R$)</label>
                <input type="text" inputMode="decimal" value={form.sale_price} onChange={e => setForm({ ...form, sale_price: e.target.value })} className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div className="col-span-2">
                <label className="text-xs uppercase tracking-widest opacity-60">Estoque atual</label>
                <input type="number" value={form.initial_stock} onChange={e => setForm({ ...form, initial_stock: e.target.value })} className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={handleSave} className="flex-1 py-3 bg-primary text-primary-foreground rounded-lg font-bold hover:opacity-90">Salvar</button>
              <button onClick={() => setShowForm(false)} className="px-6 py-3 rounded-lg border border-border hover:bg-muted">Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryFeature;