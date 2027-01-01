import { closeOnBackdrop } from '../utils/closeOnBackdrop';
import React, { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { useAuth } from '../hooks/useAuth';
import { isValidEmail } from '../utils/validators';
import { identifyDocument } from '../utils/documentType';

const Icon = ({ path }: { path: string }) => (
  <svg className="w-[18px] h-[18px] stroke-current fill-none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
    <path d={path} />
  </svg>
);

const ICONS = {
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z',
  home: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  doc: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
  info: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 11v5m0-9v.2',
};

const TIPS = [
  'O nome ou razão social é obrigatório.',
  'Telefone e e-mail facilitam campanhas e contato rápido.',
  'CPF e CNPJ ajudam na emissão de cupons e notas.',
];

const emptyForm = {
  name: '', email: '', phone: '', document: '',
  zip_code: '', city: '', state: '', address: '', notes: '',
};

export const CustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const { store } = useAuth();

  useEffect(() => { loadCustomers(); }, [store?.id]);

  const loadCustomers = async () => {
    if (!store?.id) return;
    const list = await db.customers.where('store_id').equals(store.id).and(c => c.is_active).toArray();
    setCustomers(list);
  };

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.phone || '').includes(search) ||
    (c.document || '').includes(search)
  );

  const openForm = (customer?: any) => {
    if (customer) {
      setEditingCustomer(customer);
      setForm({
        name: customer.name,
        email: customer.email || '',
        phone: customer.phone || '',
        document: customer.document || '',
        zip_code: customer.zip_code || '',
        city: customer.city || '',
        state: customer.state || '',
        address: customer.address || '',
        notes: customer.notes || '',
      });
    } else {
      setEditingCustomer(null);
      setForm(emptyForm);
    }
    setErrors({});
    setShowForm(true);
  };

  const handleSave = async () => {
    if (store?.id == null || saving) return;
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Nome é obrigatório';
    if (form.email && !isValidEmail(form.email)) errs.email = 'E-mail inválido';
    const document = identifyDocument(form.document);
    if (!document.valid) errs.document = 'Informe 11 dígitos para CPF ou 14 para CNPJ, ou deixe em branco.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const data = {
      store_id: store.id,
      name: form.name,
      email: form.email || undefined,
      phone: form.phone || undefined,
      document: document.digits || undefined,
      document_type: document.type,
      zip_code: form.zip_code || undefined,
      city: form.city || undefined,
      state: form.state || undefined,
      address: form.address || undefined,
      notes: form.notes || undefined,
      is_active: true,
      created_at: editingCustomer?.created_at || new Date().toISOString(),
    };

    setSaving(true);
    try {
      if (editingCustomer?.id) await db.customers.update(editingCustomer.id, data);
      else await db.customers.add(data);
      await loadCustomers(); setShowForm(false);
    } catch { setErrors({ general: 'Não foi possível salvar o cliente. Tente novamente.' }); }
    finally { setSaving(false); }
  };

  const handleDelete = async (customer: any) => {
    if (!window.confirm(`Excluir "${customer.name}"?`)) return;
    await db.customers.update(customer.id, { is_active: false });
    loadCustomers();
  };

  return (
    <div className="p-6 h-full bg-background text-foreground overflow-y-auto">
      <header className="flex justify-between items-center mb-6">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-primary mb-1">Vendra · Cadastros</p>
          <h1 className="text-2xl font-bold">Clientes</h1>
          <p className="text-sm opacity-60">{customers.length} clientes cadastrados</p>
        </div>
        <button
          onClick={() => openForm()}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition"
        >
          + Novo Cliente
        </button>
      </header>

      <div className="flex gap-4 mb-4">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por nome, email, telefone ou documento..."
          className="flex-1 p-3 rounded-lg bg-card border border-input outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      <div className="flex gap-4">
        <div className="flex-1 min-w-0 bg-card rounded-xl border border-border overflow-hidden">
          <div className="table-scroll"><table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="p-3 font-semibold text-left">Nome</th>
                <th className="p-3 font-semibold text-left hidden sm:table-cell">Documento</th>
                <th className="p-3 font-semibold text-left hidden md:table-cell">Telefone / E-mail</th>
                <th className="p-3 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={4} className="p-10 text-center opacity-50">Nenhum cliente cadastrado.</td></tr>
              ) : filtered.map(c => (
                <tr key={c.id} className="border-b border-border/40 hover:bg-muted/20">
                  <td className="p-3 font-medium">{c.name}</td>
                  <td className="p-3 hidden sm:table-cell font-mono text-xs opacity-60">{c.document || '—'}</td>
                  <td className="p-3 hidden md:table-cell text-xs opacity-60">{c.phone || c.email || '—'}</td>
                  <td className="p-3 text-right space-x-2">
                    <button onClick={() => openForm(c)} className="px-3 py-1 rounded border border-border text-xs hover:bg-muted transition">Editar</button>
                    {c.is_active !== false && (
                      <button onClick={() => handleDelete(c)} className="px-3 py-1 rounded border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs transition">Excluir</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>

        {/* Dicas panel */}
        <aside className="hidden xl:block w-[245px] flex-shrink-0 bg-card rounded-xl border border-border p-5 h-fit">
          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center mb-3">
            <Icon path={ICONS.info} />
          </div>
          <h2 className="text-base font-semibold mb-1">Dicas do cadastro</h2>
          <p className="text-xs text-muted-foreground mb-3">Cadastre apenas os dados necessários para atender o cliente.</p>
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={closeOnBackdrop(() => setShowForm(false))}>
          <div className="bg-card rounded-xl border border-border w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-border">
              <h2 className="text-xl font-bold">{editingCustomer ? 'Editar Cliente' : 'Adicionar cliente'}</h2>
              <p className="text-sm text-muted-foreground">Mantenha os contatos organizados para vendas e ordens de serviço.</p>
            </div>

            <div className="p-6 space-y-6">
              <section>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center"><Icon path={ICONS.person} /></div>
                  <div>
                    <h3 className="font-semibold text-sm">Dados pessoais</h3>
                    <p className="text-xs text-muted-foreground">Identificação do cliente.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="field sm:col-span-2">
                    <label className="text-xs font-semibold text-muted-foreground">Nome ou razão social *</label>
                    <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nome completo" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                    {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">CPF / CNPJ</label>
                    <input value={form.document} onChange={e => setForm({ ...form, document: e.target.value })} placeholder="Documento (opcional)" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary font-mono text-xs" />
                    {!errors.document && identifyDocument(form.document).type && <small className="text-muted-foreground">Identificado como {identifyDocument(form.document).type?.toUpperCase()}</small>}
                    {errors.document && <p className="text-xs text-destructive mt-1">{errors.document}</p>}
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Telefone</label>
                    <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="(00) 00000-0000" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary font-mono text-xs" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">E-mail</label>
                    <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="cliente@exemplo.com" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                    {errors.email && <p className="text-xs text-destructive mt-1">{errors.email}</p>}
                  </div>
                </div>
              </section>

              <section>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center"><Icon path={ICONS.home} /></div>
                  <div>
                    <h3 className="font-semibold text-sm">Endereço</h3>
                    <p className="text-xs text-muted-foreground">Preencha se for necessário para atendimento ou entrega.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">CEP</label>
                    <input value={form.zip_code} onChange={e => setForm({ ...form, zip_code: e.target.value })} placeholder="00000-000" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary font-mono text-xs" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Cidade</label>
                    <input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="Cidade" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                  <div className="field">
                    <label className="text-xs font-semibold text-muted-foreground">Estado (UF)</label>
                    <input value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} placeholder="UF" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary uppercase" maxLength={2} />
                  </div>
                  <div className="field sm:col-span-3">
                    <label className="text-xs font-semibold text-muted-foreground">Endereço / Logradouro</label>
                    <input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Rua, número, complemento" className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary" />
                  </div>
                </div>
              </section>

              <section>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center"><Icon path={ICONS.doc} /></div>
                  <div>
                    <h3 className="font-semibold text-sm">Observações</h3>
                    <p className="text-xs text-muted-foreground">Notas internas opcionais.</p>
                  </div>
                </div>
                <div className="field">
                  <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Preferências de contato ou atendimento" rows={2} className="w-full p-2.5 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary resize-y" />
                </div>
              </section>
            </div>

            <div className="flex gap-3 justify-end p-4 border-t border-border bg-muted/20">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-md border border-border hover:bg-muted transition">Cancelar</button>
              {errors.general && <p role="alert" className="text-sm text-destructive">{errors.general}</p>}
              <button disabled={saving} onClick={handleSave} className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium hover:opacity-90 transition">{saving ? 'Salvando...' : 'Salvar cliente'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
