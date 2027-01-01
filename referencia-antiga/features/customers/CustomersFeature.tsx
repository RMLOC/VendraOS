import React, { useState, useEffect } from 'react';
import { db } from '../../lib/db';
import { isValidEmail, isValidCNPJ, isValidCPF, isValidPhone } from '../../utils/validators';

export interface Customer {
  id?: number;
  tenant_id: string;
  name: string;
  email?: string;
  phone?: string;
  document?: string; // CNPJ or CPF
  document_type?: 'cpf' | 'cnpj';
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  birth_date?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

const emptyForm: Omit<Customer, 'id' | 'created_at' | 'updated_at'> = {
  tenant_id: 'default-tenant',
  name: '',
  email: undefined,
  phone: undefined,
  document: undefined,
  document_type: undefined,
  address: undefined,
  city: undefined,
  state: undefined,
  zip_code: undefined,
  birth_date: undefined,
  is_active: true,
};

export const CustomersFeature: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState({ ...emptyForm });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const data = await (db as any).customers?.orderBy('name')?.toArray() || [];
      setCustomers(data);
    } catch {
      setCustomers([]);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!form.name.trim()) {
      newErrors.name = 'Nome é obrigatório';
    }

    if (form.email && !isValidEmail(form.email)) {
      newErrors.email = 'Email inválido';
    }

    if (form.document) {
      if (form.document_type === 'cpf' && !isValidCPF(form.document)) {
        newErrors.document = 'CPF inválido';
      } else if (form.document_type === 'cnpj' && !isValidCNPJ(form.document)) {
        newErrors.document = 'CNPJ inválido';
      }
    }

    if (form.phone && !isValidPhone(form.phone)) {
      newErrors.phone = 'Telefone inválido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleOpenForm = (customer?: Customer) => {
    if (customer) {
      setEditingCustomer(customer);
      setForm({
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        document: customer.document,
        document_type: customer.document_type,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        zip_code: customer.zip_code,
        birth_date: customer.birth_date,
        is_active: customer.is_active,
        tenant_id: customer.tenant_id,
      });
    } else {
      setEditingCustomer(null);
      setForm({ ...emptyForm });
    }
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    const customer: Customer = {
      ...form,
      tenant_id: 'default-tenant',
      created_at: new Date().toISOString(),
      updated_at: editingCustomer ? new Date().toISOString() : undefined,
    };

    try {
      if (editingCustomer?.id) {
        await (db as any).customers?.update(editingCustomer.id, customer);
      } else {
        await (db as any).customers?.add(customer);
      }
      loadCustomers();
      setShowForm(false);
    } catch (error) {
      console.error('Erro ao salvar cliente:', error);
    }
  };

  const handleDelete = async (customer: Customer) => {
    if (!window.confirm(`Excluir "${customer.name}"?`)) return;
    try {
      await (db as any).customers?.delete(customer.id!);
      loadCustomers();
    } catch (error) {
      console.error('Erro ao excluir cliente:', error);
    }
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.phone || '').includes(search.replace(/\D/g, ''))
  );

  return (
    <div className="p-4 h-full bg-background text-foreground overflow-y-auto">
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Clientes</h1>
          <p className="text-sm opacity-60">{customers.length} clientes cadastrados</p>
        </div>
        <button
          onClick={() => handleOpenForm()}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition"
        >
          + Novo Cliente
        </button>
      </header>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por nome, email ou telefone..."
          className="w-full p-3 rounded-md bg-card border border-input outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Customers list */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-card rounded-xl border border-border p-8 text-center opacity-60">
          <p>Nenhum cliente encontrado.</p>
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="p-3 font-semibold text-left">Nome</th>
                <th className="p-3 font-semibold text-left hidden sm:table-cell">Documento</th>
                <th className="p-3 font-semibold text-left hidden md:table-cell">Telefone</th>
                <th className="p-3 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map(customer => (
                <tr key={customer.id} className="border-b border-border/40 hover:bg-muted/20">
                  <td className="p-3 font-medium">
                    {customer.name}
                    {customer.is_active === false && (
                      <span className="text-xs opacity-40">(inativo)</span>
                    )}
                  </td>
                  <td className="p-3 hidden sm:table-cell font-mono text-xs opacity-60">
                    {customer.document || '—'}
                  </td>
                  <td className="p-3 hidden md:table-cell font-mono text-xs opacity-60">
                    {customer.phone || '—'}
                  </td>
                  <td className="p-3 text-right space-x-2">
                    <button
                      onClick={() => handleOpenForm(customer)}
                      className="px-3 py-1 rounded border border-border text-xs hover:bg-muted transition"
                    >
                      Editar
                    </button>
                    {customer.is_active !== false && (
                      <button
                        onClick={() => handleDelete(customer)}
                        className="px-3 py-1 rounded border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs transition"
                      >
                        Excluir
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-card rounded-xl border border-border p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4">{editingCustomer ? 'Editar Cliente' : 'Novo Cliente'}</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">Nome *</label>
                <input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className={`w-full mt-1 p-3 rounded-md bg-background border ${errors.name ? 'border-destructive' : 'border-input'} outline-none focus:ring-2 focus:ring-primary`}
                />
                {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs uppercase tracking-widest opacity-60">Tipo Documento</label>
                  <select
                    value={form.document_type}
                    onChange={e => setForm({ ...form, document_type: e.target.value as any || undefined })}
                    className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Selecionar</option>
                    <option value="cpf">CPF</option>
                    <option value="cnpj">CNPJ</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest opacity-60">Documento *</label>
                  <input
                    value={form.document || ''}
                    onChange={e => {
                      const clean = e.target.value.replace(/\D/g, '');
                      setForm({ ...form, document: clean });
                    }}
                    className={`w-full mt-1 p-3 rounded-md bg-background border font-mono text-xs ${errors.document ? 'border-destructive' : 'border-input'} outline-none focus:ring-2 focus:ring-primary`}
                    placeholder={form.document_type === 'cpf' ? '000.000.000-00' : '00.000.000/0001-00'}
                  />
                  {errors.document && <p className="text-xs text-destructive mt-1">{errors.document}</p>}
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest opacity-60">Email</label>
                  <input
                    type="email"
                    value={form.email || ''}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    className={`w-full mt-1 p-3 rounded-md bg-background border ${errors.email ? 'border-destructive' : 'border-input'} outline-none focus:ring-2 focus:ring-primary`}
                  />
                  {errors.email && <p className="text-xs text-destructive mt-1">{errors.email}</p>}
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest opacity-60">Telefone</label>
                  <input
                    type="tel"
                    value={form.phone || ''}
                    onChange={e => {
                      const clean = e.target.value.replace(/\D/g, '');
                      setForm({ ...form, phone: clean });
                    }}
                    className={`w-full mt-1 p-3 rounded-md bg-background border font-mono text-xs ${errors.phone ? 'border-destructive' : 'border-input'} outline-none focus:ring-2 focus:ring-primary`}
                    placeholder="(00) 00000-0000"
                  />
                  {errors.phone && <p className="text-xs text-destructive mt-1">{errors.phone}</p>}
                </div>
              </div>

              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">Data de Nascimento</label>
                <input
                  type="date"
                  value={form.birth_date || ''}
                  onChange={e => setForm({ ...form, birth_date: e.target.value })}
                  className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="text-xs uppercase tracking-widest opacity-60">Endereço</label>
                <textarea
                  value={form.address || ''}
                  onChange={e => setForm({ ...form, address: e.target.value })}
                  className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs uppercase tracking-widest opacity-60">Cidade</label>
                  <input
                    value={form.city || ''}
                    onChange={e => setForm({ ...form, city: e.target.value })}
                    className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest opacity-60">Estado</label>
                  <input
                    value={form.state || ''}
                    onChange={e => setForm({ ...form, state: e.target.value })}
                    className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
                    placeholder="SP"
                    maxLength={2}
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest opacity-60">CEP</label>
                  <input
                    type="text"
                    value={form.zip_code || ''}
                    onChange={e => {
                      const clean = e.target.value.replace(/\D/g, '');
                      setForm({ ...form, zip_code: clean });
                    }}
                    className="w-full mt-1 p-3 rounded-md bg-background border border-input outline-none focus:ring-2 focus:ring-primary font-mono text-xs"
                    placeholder="00000-000"
                  />
                </div>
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

export default CustomersFeature;