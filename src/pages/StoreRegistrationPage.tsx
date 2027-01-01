import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { db } from '../lib/db';
import { hashPassword } from '../lib/crypto';
import { Store } from '../types';

export const StoreRegistrationPage: React.FC = () => {
  const [stores, setStores] = useState<Store[]>([]);
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreEmail, setNewStoreEmail] = useState('');
  const [newStorePassword, setNewStorePassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { store, user } = useAuth();
  const navigate = useNavigate();

  // Only owner can manage stores
  const isOwner = user?.role === 'owner';

  const loadStores = async () => {
    if (!store) return;
    const allStores = await db.stores.toArray();
    setStores(allStores);
  };

  useEffect(() => {
    loadStores();
  }, [store?.id]);

  const handleAddStore = async () => {
    if (!newStoreName || !newStoreEmail || newStorePassword.length < 6) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const passwordHash = await hashPassword(newStorePassword);

      const newStore: Store = {
        name: newStoreName,
        owner_email: newStoreEmail,
        owner_password_hash: passwordHash,
        is_active: true,
        created_at: new Date().toISOString(),
        api_key: crypto.randomUUID(),
      };

      const storeId = await db.stores.add(newStore);

      const newUser = {
        store_id: storeId,
        name: 'Proprietário',
        email: newStoreEmail,
        role: 'owner' as const,
        password_hash: passwordHash,
        is_active: true,
        created_at: new Date().toISOString(),
      };

      await db.users.add(newUser as any);

      setNewStoreName('');
      setNewStoreEmail('');
      setNewStorePassword('');
      setSuccess('Loja criada! Credenciais geradas para o novo dono:');
    } catch (err) {
      setError('Erro ao criar loja');
    } finally {
      setLoading(false);
      loadStores();
    }
  };

  const handleToggleActive = async (s: Store) => {
    await db.stores.update(s.id!, { is_active: !s.is_active });
    loadStores();
  };

  if (!isOwner) {
    return (
      <div className="p-4 h-full bg-background text-foreground overflow-y-auto flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-xl font-bold mb-2">Acesso Restrito</h2>
          <p className="opacity-60">Apenas o proprietário da loja principal pode gerenciar lojas.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 h-full bg-background text-foreground overflow-y-auto">
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Gerenciamento de Lojas</h1>
          <p className="text-sm opacity-60">Gerencie suas lojas e adicione novas</p>
        </div>
      </header>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-600 p-3 rounded-lg mb-4">
          {success}
        </div>
      )}

      {/* Lista de Lojas */}
      <div className="bg-card rounded-xl border border-border mb-6">
        <div className="p-4 border-b border-border">
          <h2 className="text-lg font-bold">Suas Lojas ({stores.length})</h2>
        </div>
        <div className="divide-y divide-border">
          {stores.map(s => (
            <div key={s.id} className="p-4 flex justify-between items-center">
              <div>
                <div className="font-medium">{s.name}</div>
                <div className="text-sm opacity-60">{s.owner_email}</div>
              </div>
              <div className="flex items-center gap-4">
                <span className={`px-2 py-1 rounded-full text-xs ${
                  s.is_active ? 'bg-emerald-500/15 text-emerald-600' : 'bg-gray-500/15 text-gray-600'
                }`}>
                  {s.is_active ? 'Ativa' : 'Inativa'}
                </span>
                <button
                  onClick={() => handleToggleActive(s)}
                  className="px-3 py-1 text-xs text-blue-600 hover:text-blue-800 underline"
                >
                  {s.is_active ? 'Desativar' : 'Ativar'}
                </button>
              </div>
            </div>
          ))}
          {stores.length === 0 && (
            <div className="p-8 text-center opacity-50">
              Nenhuma loja cadastrada ainda.
            </div>
          )}
        </div>
      </div>

      {/* Adicionar Nova Loja */}
      <div className="bg-card rounded-xl border border-border p-4 mb-6">
        <h3 className="font-bold mb-4">Adicionar Nova Loja</h3>
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Nome da loja"
            value={newStoreName}
            onChange={e => setNewStoreName(e.target.value)}
            className="w-full p-3 border border-border rounded-lg"
          />
          <input
            type="email"
            placeholder="Email do dono da loja"
            value={newStoreEmail}
            onChange={e => setNewStoreEmail(e.target.value)}
            className="w-full p-3 border border-border rounded-lg"
          />
          <input
            type="password"
            placeholder="Senha (mínimo 6 caracteres)"
            value={newStorePassword}
            onChange={e => setNewStorePassword(e.target.value)}
            className="w-full p-3 border border-border rounded-lg"
          />
          <button
            onClick={handleAddStore}
            disabled={loading || !newStoreName || !newStoreEmail || newStorePassword.length < 6}
            className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50"
          >
            {loading ? 'Criando...' : 'Adicionar Loja'}
          </button>
        </div>
      </div>
    </div>
  );
};