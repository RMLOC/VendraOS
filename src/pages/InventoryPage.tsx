import { nextInternalBarcode, generateSkuCode, eanCheckDigit } from '../utils/barcode';
import { closeOnBackdrop } from '../utils/closeOnBackdrop';
import React, { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency } from '../utils/formatters';
import { reorderQuantity } from '../utils/operationInsights';

const Icon = ({ path }: { path: string }) => (
  <svg className="w-[18px] h-[18px] stroke-current fill-none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
    <path d={path} />
  </svg>
);

const ICONS = {
  box: 'm12 3 9 5-9 5-9-5 9-5Zm-9 5v8l9 5 9-5V8m-9 5v8',
  doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h7',
  info: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 11v5m0-9v.2',
};

const TIPS = [
  'O nome e o preço de venda são obrigatórios.',
  'O código de barras pode ficar vazio.',
  'Defina um estoque mínimo para acompanhar reposições.',
];

const emptyForm = {
  name: '', sku: '', barcode: '', category: '',
  cost_price: '', sale_price: '', min_stock: '0', quantity: '0', description: '',
};

export const InventoryPage: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [skuMode, setSkuMode] = useState<'auto' | 'manual'>('manual');
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const { store, profile } = useAuth();

  useEffect(() => { loadProducts(); }, [store?.id]);

  const loadProducts = async (overrideStoreId?: any) => {
    const activeStoreId = overrideStoreId ?? store?.id;
    if (!activeStoreId) return;
    const prods = await db.products.where('store_id').equals(activeStoreId).and(p => p.is_active).toArray();
    const inventories = await db.inventory.where('store_id').equals(activeStoreId).toArray();
    const invMap: Record<number, number> = {};
    inventories.forEach(i => { if (i.product_id) invMap[i.product_id] = i.quantity; });

    const cats = [...new Set(prods.filter(p => p.category).map(p => p.category))].sort();
    setCategories(cats as string[]);
    setProducts(prods.map(p => ({ ...p, quantity: invMap[p.id!] ?? 0 })));
  };

  const filtered = products.filter(p => (!criticalOnly || reorderQuantity(p.quantity, p.min_stock) > 0) && (
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase()) ||
    (p.barcode || '').includes(search)
  ));

  const openForm = (product?: any) => {
    setFormError('');
    if (product) {
      setEditingProduct(product);
      setForm({
        name: product.name,
        sku: product.sku,
        barcode: product.barcode || '',
        category: product.category || '',
        cost_price: String(product.cost_price),
        sale_price: String(product.sale_price),
        min_stock: String(product.min_stock),
        quantity: String(product.quantity),
        description: product.description || '',
      });
    } else {
      setEditingProduct(null);
      setForm(emptyForm);
    }
    setShowForm(true);
  };

    const buildFallbackBarcode = () => {
    const base = '20' + String(Date.now()).slice(-10).padStart(10, '0');
    return base + eanCheckDigit(base);
  };

  const generateBarcode = async () => {
    try {
      const existing = store?.id != null
        ? (await db.products.where('store_id').equals(store.id).toArray())
            .filter(item => item.id !== editingProduct?.id)
            .map(item => item.barcode)
        : [];
      const nextCode = nextInternalBarcode(existing);
      setForm(previous => ({ ...previous, barcode: nextCode }));
      setFormError('');
    } catch {
      setForm(previous => ({ ...previous, barcode: buildFallbackBarcode() }));
      setFormError('');
    }
  };

  const handleModalKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (target.tagName === 'TEXTAREA') return;
    if (target.tagName === 'BUTTON' && (target as HTMLButtonElement).type === 'button') return;
    e.preventDefault();
    void handleSave();
  };

  const resolveStoreId = async (): Promise<number | null> => {
    if (store?.id != null) return store.id;
    const profileStoreId = (profile as { store_id?: number | null } | null)?.store_id;
    if (profileStoreId != null) return profileStoreId;
    const firstStore = await db.stores.toCollection().first().catch(() => undefined);
    return firstStore?.id ?? null;
  };

  const handleSave = async () => {
    if (saving) return;
    const resolvedStoreId = await resolveStoreId();
    if (resolvedStoreId == null) { setFormError('Loja n?o identificada. Recarregue a p?gina e tente novamente.'); return; }
    const storeId = resolvedStoreId as any;
    setFormError('');
    if (!form.name.trim() || !form.sku.trim()) { setFormError('Informe o nome e o código interno.'); return; }
    if (!form.sale_price || !Number.isFinite(Number(form.sale_price)) || Number(form.sale_price) <= 0 ||
      [form.cost_price, form.min_stock, form.quantity].some(v => v !== '' && (!Number.isFinite(Number(v)) || Number(v) < 0))) {
      setFormError('Informe um preço de venda positivo e valores de estoque e custo válidos.');
      return;
    }

    if (!Number.isInteger(Number(form.quantity)) || !Number.isInteger(Number(form.min_stock))) {
      setFormError('Estoque atual e mínimo devem ser números inteiros.'); return;
    }
    const cost = parseFloat(form.cost_price.replace(',', '.')) || 0;
    const sale = parseFloat(form.sale_price.replace(',', '.')) || 0;
    const min = parseInt(form.min_stock) || 0;
    const qty = parseInt(form.quantity) || 0;

    setSaving(true);
    try {
    await db.transaction('rw', [db.products, db.inventory], async () => {
    const duplicate = await db.products.where('store_id').equals(storeId).and(p =>
      p.is_active && p.id !== editingProduct?.id && (p.sku ?? '').toLowerCase() === form.sku.trim().toLowerCase()).first();
    if (duplicate) throw new Error('Este código interno já está em uso na loja.');
    const catalog = await db.products.where('store_id').equals(storeId).toArray();
    const barcode = form.barcode.trim() || nextInternalBarcode(catalog.filter(p => p.id !== editingProduct?.id).map(p => p.barcode));
    if (catalog.some(p => p.is_active && p.id !== editingProduct?.id && p.barcode?.trim() === barcode)) {
      throw new Error('Este código de barras já está em uso na loja.');
    }
    if (editingProduct?.id) {
      await db.products.update(editingProduct.id, {
        ...editingProduct,
        name: form.name,
        sku: form.sku.trim(),
        barcode,
        category: form.category || undefined,
        cost_price: cost,
        sale_price: sale,
        min_stock: min,
        description: form.description || undefined,
      });
      const inv = await db.inventory.where('product_id').equals(editingProduct.id).first();
      if (inv?.id != null) await db.inventory.update(inv.id, { quantity: qty, last_movement_at: new Date().toISOString() });
      else await db.inventory.add({ store_id: storeId, product_id: editingProduct.id, quantity: qty,
        reserved: 0, last_movement_at: new Date().toISOString() });
    } else {
      const productId = await db.products.add({
        store_id: storeId,
        name: form.name,
        sku: form.sku.trim(),
        barcode,
        category: form.category || undefined,
        cost_price: cost,
        sale_price: sale,
        min_stock: min,
        description: form.description || undefined,
        is_active: true,
        created_at: new Date().toISOString(),
      });
      await db.inventory.add({
        store_id: storeId,
        product_id: productId,
        quantity: qty,
        reserved: 0,
        last_movement_at: new Date().toISOString(),
      });
    }
    });

    try { await loadProducts(storeId); } catch (loadErr) { console.error('[InventoryPage] loadProducts', loadErr); }
    setShowForm(false);
    } catch (error) {
      console.error('[InventoryPage] handleSave', error);
      setFormError(error instanceof Error ? error.message : 'Não foi possível salvar o produto.');
    } finally { setSaving(false); }
  };

  const handleDelete = async (product: any) => {
    if (!window.confirm(`Excluir "${product.name}"?`)) return;
    await db.products.update(product.id, { is_active: false });
    loadProducts();
  };

  const getStockStatus = (p: any) => {
    if (p.quantity <= 0) return { label: 'Sem estoque', cls: 'bg-red-500/15 text-red-600' };
    if (p.quantity <= p.min_stock) return { label: 'Crítico', cls: 'bg-amber-500/15 text-amber-600' };
    return { label: 'Normal', cls: 'bg-emerald-500/15 text-emerald-600' };
  };

  const lowStockCount = products.filter(p => p.quantity <= p.min_stock).length;
  const outOfStockCount = products.filter(p => p.quantity <= 0).length;
  const replenishment = products.filter(p => reorderQuantity(p.quantity, p.min_stock) > 0);
  const exportReplenishment = () => {
    const cell = (v: unknown) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const rows = [['SKU','Produto','Estoque atual','Estoque mínimo','Reposição sugerida'],
      ...replenishment.map(p => [p.sku,p.name,p.quantity,p.min_stock,reorderQuantity(p.quantity,p.min_stock)])];
    const blob = new Blob(['\ufeff' + rows.map(row => row.map(cell).join(';')).join('\r\n')], {type:'text/csv;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = 'reposicao-estoque.csv'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="p-6 bg-background text-foreground">
      <header className="sticky top-0 z-10 flex justify-between items-center mb-6 py-2 bg-background/95 backdrop-blur border-b border-border/60">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-primary mb-1">Vendra · Cadastros</p>
          <h1 className="text-2xl font-bold">Estoque</h1>
          <p className="text-sm opacity-60">{products.length} produtos • {outOfStockCount} sem estoque • {lowStockCount} crítico</p>
        </div>
        <button
          onClick={() => openForm()}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition"
        >
          + Novo Produto
        </button>
      </header>

      <section className="replenishment-panel">
        <div><p className="workspace-eyebrow">Reposição</p><h2>Produtos para repor</h2>
          <p>{replenishment.length} produto(s) abaixo ou no estoque mínimo. A sugestão usa o dobro do mínimo, com pelo menos uma unidade.</p>
        </div>
        <div className="replenishment-actions">
          <button className="workspace-secondary" onClick={() => setCriticalOnly(!criticalOnly)} aria-pressed={criticalOnly}>
            {criticalOnly ? 'Ver todos' : 'Filtrar críticos'}
          </button>
          <button className="workspace-secondary" disabled={!replenishment.length} onClick={exportReplenishment}>Exportar lista</button>
        </div>
        {criticalOnly && replenishment.length > 0 && <div className="replenishment-list">
          {replenishment.map(p => <div key={p.id}><span>{p.name}</span><b>+{reorderQuantity(p.quantity,p.min_stock)} sugeridas</b></div>)}
        </div>}
      </section>

      <div className="flex gap-4 mb-4">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por nome, SKU ou código de barras..."
          className="flex-1 p-3 rounded-lg bg-card border border-input outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      <div className="layout-grid flex gap-4">
        <div className="flex-1 min-w-0 bg-card rounded-xl border border-border overflow-hidden">
          <div className="table-scroll"><table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="p-3 font-semibold text-left">SKU</th>
                <th className="p-3 font-semibold text-left">Produto</th>
                <th className="p-3 font-semibold hidden sm:table-cell text-left">Categoria</th>
                <th className="p-3 font-semibold text-right">Custo</th>
                <th className="p-3 font-semibold text-right">Venda</th>
                <th className="p-3 font-semibold text-right">Margem</th>
                <th className="p-3 font-semibold text-right">Estoque</th>
                <th className="p-3 font-semibold text-center">Status</th>
                <th className="p-3 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} className="p-10 text-center opacity-50">Nenhum produto encontrado. Cadastre o primeiro!</td></tr>
              ) : filtered.map(p => {
                const status = getStockStatus(p);
                const margin = p.sale_price > 0 ? ((p.sale_price - p.cost_price) / p.sale_price * 100) : 0;
                return (
                  <tr key={p.id} className="border-b border-border/40 hover:bg-muted/20">
                    <td className="p-3 font-mono text-xs opacity-60">{p.sku}</td>
                    <td className="p-3 font-medium">{p.name}</td>
                    <td className="p-3 hidden sm:table-cell text-xs opacity-60">{p.category || '—'}</td>
                    <td className="p-3 text-right">{formatCurrency(p.cost_price)}</td>
                    <td className="p-3 text-right font-medium">{formatCurrency(p.sale_price)}</td>
                    <td className={`p-3 text-right ${margin < 15 ? 'text-amber-600' : 'text-emerald-600'}`}>{margin.toFixed(0)}%</td>
                    <td className="p-3 text-right font-mono">{p.quantity}</td>
                    <td className="p-3 text-center"><span className={`px-2 py-1 rounded-full text-xs font-medium ${status.cls}`}>{status.label}</span></td>
                    <td className="p-3 text-right space-x-2">
                      <button onClick={() => openForm(p)} className="px-3 py-1 rounded border border-border text-xs hover:bg-muted transition">Editar</button>
                      {p.is_active !== false && (
                        <button onClick={() => handleDelete(p)} className="px-3 py-1 rounded border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs transition">Excluir</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        </div>

        {/* Dicas panel */}
        <aside className="hidden xl:block w-[245px] flex-shrink-0 bg-card rounded-xl border border-border p-5 h-fit">
          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center mb-3">
            <Icon path={ICONS.info} />
          </div>
          <h2 className="text-base font-semibold mb-1">Dicas do cadastro</h2>
          <p className="text-xs text-muted-foreground mb-3">Use uma identificação clara para localizar o item no caixa.</p>
          <div className="h-px bg-border mb-3" />
          {TIPS.map((tip, i) => (
            <div key={i} className="flex gap-2 text-xs text-muted-foreground mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
              <span>{tip}</span>
            </div>
          ))}
        </aside>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={closeOnBackdrop(() => { if (!saving) setShowForm(false); })}>
          <div className="bg-card rounded-xl border border-border w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-border">
              <h2 className="text-xl font-bold">{editingProduct ? 'Editar Produto' : 'Adicionar produto'}</h2>
              <p className="text-sm text-muted-foreground">Organize o catálogo e acompanhe os dados de venda e estoque.</p>
            </div>

            <div className="p-6 space-y-6">
              <section>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center"><Icon path={ICONS.box} /></div>
                  <div>
                    <h3 className="font-semibold text-sm">Identificação</h3>
                    <p className="text-xs text-muted-foreground">Dados usados no catálogo.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="field sm:col-span-2">
                    <label className="text-xs font-semibold text-muted-foreground">Nome do produto *</label>
                    <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Cabo USB-C 1 m" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Código interno (SKU) *</label>
                    <input value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} placeholder="Ex.: CAB-001" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary font-mono text-xs" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Código de barras</label>
                    <input value={form.barcode} onChange={e => setForm({ ...form, barcode: e.target.value })} placeholder="Leia ou digite o código" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary font-mono text-xs" />
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
    <button type="button" onClick={generateBarcode} className="text-xs text-primary font-semibold">Gerar código de barras</button>
    <button type="button" onClick={() => { setSkuMode('auto'); setForm(prev => ({ ...prev, sku: generateSkuCode(prev.name, prev.category) })); }} className="text-xs text-primary font-semibold">SKU automático</button>
    <button type="button" onClick={() => setSkuMode('manual')} className={skuMode === 'manual' ? 'text-xs font-semibold underline' : 'text-xs text-muted-foreground'}>SKU manual</button>
  </div>
                    <small className="text-muted-foreground">Se ficar vazio, será gerado ao salvar.</small>
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Categoria</label>
                    <input list="categories" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Selecione ou digite" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                    <datalist id="categories">{categories.map(c => <option key={c} value={c} />)}</datalist>
                  </div>
                </div>
              </section>

              <section>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center"><Icon path={ICONS.box} /></div>
                  <div>
                    <h3 className="font-semibold text-sm">Valores e estoque</h3>
                    <p className="text-xs text-muted-foreground">Informações comerciais do produto.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Preço de venda (R$) *</label>
                    <input type="number" step="0.01" value={form.sale_price} onChange={e => setForm({ ...form, sale_price: e.target.value })} placeholder="0,00" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Custo (R$)</label>
                    <input type="number" step="0.01" value={form.cost_price} onChange={e => setForm({ ...form, cost_price: e.target.value })} placeholder="0,00" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Estoque atual</label>
                    <input type="number" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} placeholder="0" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Estoque mínimo</label>
                    <input type="number" value={form.min_stock} onChange={e => setForm({ ...form, min_stock: e.target.value })} placeholder="0" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                </div>
              </section>

              <section>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center"><Icon path={ICONS.doc} /></div>
                  <div>
                    <h3 className="font-semibold text-sm">Observações</h3>
                    <p className="text-xs text-muted-foreground">Informações adicionais opcionais.</p>
                  </div>
                </div>
                <div className="field">
                  <label className="text-xs font-semibold text-muted-foreground">Descrição</label>
                  <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Detalhes do produto" rows={3} className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary resize-y" />
                </div>
              </section>
            </div>

            {formError && <p role="alert" className="px-6 pb-3 text-sm text-destructive">{formError}</p>}
            <div className="flex gap-3 justify-end p-4 border-t border-border bg-muted/20">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-md border border-border hover:bg-muted transition">Cancelar</button>
            <button disabled={saving} onClick={handleSave} className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium hover:opacity-90 transition disabled:opacity-50">{saving ? 'Salvando...' : 'Salvar produto'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
