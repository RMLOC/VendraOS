import React, { useEffect, useState } from 'react';
import { db } from '../lib/db';
import { hashPassword } from '../lib/crypto';
import { useAuth } from '../hooks/useAuth';
import type { Store, User } from '../types';

const SUPERADMIN_EMAIL = (
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPERADMIN_EMAIL || ''
).trim().toLowerCase();

export const isSuperAdminUser = (user?: User | null): boolean => {
  if (!user?.email || !SUPERADMIN_EMAIL) return false;
  return user.email.trim().toLowerCase() === SUPERADMIN_EMAIL;
};

export const SuperAdminStoresPage: React.FC = () => {
  const { user } = useAuth();
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');

  const [editingStore, setEditingStore] = useState<Store | null>(null);
  const [editName, setEditName] = useState('');
  const [editOwnerEmail, setEditOwnerEmail] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [editNewPassword, setEditNewPassword] = useState('');

  const allowed = isSuperAdminUser(user);

  const loadStores = async () => {
    setLoading(true);
    try {
      const list = await db.stores.toArray();
      list.sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
      setStores(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (allowed) loadStores();
    else setLoading(false);
  }, [allowed]);

  if (!allowed) {
    return (
      <div className="p-6 max-w-xl mx-auto">
        <div className="bg-card border border-border rounded-xl p-6 space-y-2">
          <h1 className="text-xl font-bold">Acesso restrito</h1>
          <p className="text-sm text-muted-foreground">
            Esta tela de cadastro de lojas só abre para o login do administrador master da plataforma.
          </p>
        </div>
      </div>
    );
  }

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    const cleanName = storeName.trim();
    const cleanOwnerName = ownerName.trim() || 'Proprietário';
    const cleanEmail = ownerEmail.trim().toLowerCase();
    const cleanPassword = ownerPassword.trim();

    if (!cleanName || !cleanEmail || !cleanPassword) {
      setError('Preencha nome da loja, e-mail do lojista e senha inicial.');
      return;
    }

    setSaving(true);
    try {
      const existingUser = (await db.users.toArray()).find(
        u => (u.email || '').trim().toLowerCase() === cleanEmail
      );
      if (existingUser) {
        throw new Error('Já existe um usuário cadastrado com este e-mail.');
      }

      const now = new Date().toISOString();
      const passwordHash = await hashPassword(cleanPassword);

      const storeId = await db.transaction('rw', [db.stores, db.users], async () => {
        const id = await db.stores.add({
          name: cleanName,
          owner_email: cleanEmail,
          owner_password_hash: passwordHash,
          is_active: true,
          created_at: now,
          api_key: crypto.randomUUID(),
        } as Store);

        await db.users.add({
          store_id: id,
          name: cleanOwnerName,
          email: cleanEmail,
          role: 'owner',
          password_hash: passwordHash,
          is_active: true,
          created_at: now,
        } as User);

        return id;
      });

      setStoreName('');
      setOwnerName('');
      setOwnerEmail('');
      setOwnerPassword('');
      setFeedback(`Loja "${cleanName}" cadastrada (ID #${storeId}) com proprietário ${cleanEmail}.`);
      await loadStores();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao cadastrar loja.');
    } finally {
      setSaving(false);
    }
  };

  const startEditStore = (store: Store) => {
    setError('');
    setFeedback('');
    setEditingStore(store);
    setEditName(store.name || '');
    setEditOwnerEmail(store.owner_email || '');
    setEditActive(Boolean(store.is_active));
    setEditNewPassword('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStore?.id) return;
    setError('');
    setFeedback('');

    const cleanName = editName.trim();
    const cleanEmail = editOwnerEmail.trim().toLowerCase();
    const cleanPass = editNewPassword.trim();

    if (!cleanName || !cleanEmail) {
      setError('Nome da loja e e-mail do proprietário são obrigatórios.');
      return;
    }

    setSaving(true);
    try {
      const storeId = editingStore.id;
      const oldEmail = (editingStore.owner_email || '').trim().toLowerCase();

      await db.transaction('rw', [db.stores, db.users], async () => {
        const storePatch: Partial<Store> = {
          name: cleanName,
          owner_email: cleanEmail,
          is_active: editActive,
        };
        if (cleanPass) {
          storePatch.owner_password_hash = await hashPassword(cleanPass);
        }
        await db.stores.update(storeId, storePatch);

        const storeUsers = await db.users.where('store_id').equals(storeId).toArray();
        const ownerUser =
          storeUsers.find(u => u.role === 'owner') ??
          storeUsers.find(u => (u.email || '').trim().toLowerCase() === oldEmail);

        if (ownerUser?.id != null) {
          const userPatch: Partial<User> = {
            email: cleanEmail,
            is_active: editActive,
          };
          if (cleanPass) {
            userPatch.password_hash = await hashPassword(cleanPass);
          }
          await db.users.update(ownerUser.id, userPatch);
        }
      });

      setEditingStore(null);
      setEditNewPassword('');
      setFeedback(`Loja #${storeId} atualizada com sucesso.`);
      await loadStores();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao editar loja.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStoreActive = async (store: Store) => {
    if (store.id == null) return;
    const nextActive = !store.is_active;
    await db.stores.update(store.id, { is_active: nextActive });
    await loadStores();
  };

  const handleDeleteStore = async (store: Store) => {
    if (store.id == null) return;
    if (user?.store_id === store.id) {
      setError('Você não pode excluir a loja atualmente ativa na sua sessão.');
      return;
    }

    const ok = window.confirm(
      `Excluir permanentemente a loja "${store.name}" (ID #${store.id}) e os usuários vinculados a ela?`
    );
    if (!ok) return;

    setError('');
    setFeedback('');
    setSaving(true);
    try {
      const storeId = store.id;
      await db.transaction('rw', [db.stores, db.users], async () => {
        const usersToDelete = await db.users.where('store_id').equals(storeId).toArray();
        for (const u of usersToDelete) {
          if (u.id != null) await db.users.delete(u.id);
        }
        await db.stores.delete(storeId);
      });

      if (editingStore?.id === storeId) {
        setEditingStore(null);
      }
      setFeedback(`Loja "${store.name}" (ID #${storeId}) removida.`);
      await loadStores();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao excluir loja.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Plataforma · Multiloja</p>
          <h1 className="text-2xl font-bold">Cadastro de Lojas</h1>
          <p className="text-sm text-muted-foreground">
            Logado como master: {user?.email}
          </p>
        </div>
      </header>

      <form onSubmit={handleCreateStore} className="bg-card border border-border rounded-xl p-5 space-y-4">
        <h2 className="text-base font-semibold">Nova loja e acesso do lojista</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 text-sm">
            <span className="font-medium">Nome da loja *</span>
            <input
              value={storeName}
              onChange={e => setStoreName(e.target.value)}
              placeholder="Ex.: Vendra Centro"
              className="w-full p-2.5 rounded-md bg-background border border-input"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Nome do proprietário</span>
            <input
              value={ownerName}
              onChange={e => setOwnerName(e.target.value)}
              placeholder="Ex.: Carlos Souza"
              className="w-full p-2.5 rounded-md bg-background border border-input"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">E-mail de login do lojista *</span>
            <input
              type="email"
              value={ownerEmail}
              onChange={e => setOwnerEmail(e.target.value)}
              placeholder="lojista@empresa.com"
              className="w-full p-2.5 rounded-md bg-background border border-input"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Senha inicial *</span>
            <input
              type="password"
              value={ownerPassword}
              onChange={e => setOwnerPassword(e.target.value)}
              placeholder="Mínimo recomendado: 6+ caracteres"
              className="w-full p-2.5 rounded-md bg-background border border-input"
            />
          </label>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
        {feedback && <p className="text-sm text-emerald-600">{feedback}</p>}

        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium disabled:opacity-50"
        >
          {saving ? 'Salvando...' : 'Cadastrar loja'}
        </button>
      </form>

      {editingStore && (
        <form onSubmit={handleSaveEdit} className="bg-card border border-primary/50 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Editando loja #{editingStore.id} — {editingStore.name}</h2>
            <button
              type="button"
              onClick={() => setEditingStore(null)}
              className="text-xs px-3 py-1 rounded border border-border hover:bg-muted"
            >
              Cancelar
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1 text-sm">
              <span className="font-medium">Nome da loja *</span>
              <input
                value={editName}
                onChange={e => setEditName(e.target.value)}
                className="w-full p-2.5 rounded-md bg-background border border-input"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium">E-mail do proprietário *</span>
              <input
                type="email"
                value={editOwnerEmail}
                onChange={e => setEditOwnerEmail(e.target.value)}
                className="w-full p-2.5 rounded-md bg-background border border-input"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium">Nova senha do proprietário (opcional)</span>
              <input
                type="password"
                value={editNewPassword}
                onChange={e => setEditNewPassword(e.target.value)}
                placeholder="Deixe em branco para manter"
                className="w-full p-2.5 rounded-md bg-background border border-input"
              />
            </label>
            <label className="flex items-center gap-2 text-sm pt-6">
              <input
                type="checkbox"
                checked={editActive}
                onChange={e => setEditActive(e.target.checked)}
              />
              <span>Loja ativa</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium disabled:opacity-50"
          >
            Salvar alterações
          </button>
        </form>
      )}

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left">
              <th className="p-3">ID</th>
              <th className="p-3">Loja</th>
              <th className="p-3">E-mail proprietário</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="p-4 text-muted-foreground" colSpan={5}>Carregando lojas...</td></tr>
            ) : stores.length === 0 ? (
              <tr><td className="p-4 text-muted-foreground" colSpan={5}>Nenhuma loja cadastrada.</td></tr>
            ) : (
              stores.map(s => (
                <tr key={s.id} className="border-b border-border/60">
                  <td className="p-3 font-mono">{s.id}</td>
                  <td className="p-3 font-medium">{s.name}</td>
                  <td className="p-3">{s.owner_email}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${s.is_active ? 'bg-emerald-500/15 text-emerald-600' : 'bg-red-500/15 text-red-600'}`}>
                      {s.is_active ? 'Ativa' : 'Bloqueada'}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => startEditStore(s)}
                      className="px-2.5 py-1 rounded border border-border text-xs hover:bg-muted"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStoreActive(s)}
                      className="px-2.5 py-1 rounded border border-border text-xs hover:bg-muted"
                    >
                      {s.is_active ? 'Bloquear' : 'Ativar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStore(s)}
                      disabled={saving || user?.store_id === s.id}
                      className="px-2.5 py-1 rounded border border-destructive/50 text-destructive text-xs hover:bg-destructive/10 disabled:opacity-40"
                    >
                      Excluir
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};