import React, { useState } from 'react';
import { db } from '../lib/db';
import { hashPassword } from '../lib/crypto';
import { Store } from '../types';

interface StoreManagerProps {
  currentStore: Store;
  onStoreAdded: () => void;
}

export const StoreManager: React.FC<StoreManagerProps> = ({ currentStore, onStoreAdded }) => {
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreEmail, setNewStoreEmail] = useState('');
  const [newStorePassword, setNewStorePassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleAddStore = async () => {
    if (!currentStore) return;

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

      await db.stores.add(newStore);

      // Create owner user for the new store
      const newOwner = {
        store_id: (await db.stores.toArray()).length, // rough estimate
        name: 'Proprietário',
        email: newStoreEmail,
        role: 'owner' as const,
        password_hash: passwordHash,
        is_active: true,
        created_at: new Date().toISOString(),
      };

      await db.users.add(newOwner as any);

      setNewStoreName('');
      setNewStoreEmail('');
      setNewStorePassword('');
      setSuccess('Loja criada! Compartilhe essas credenciais:');
      onStoreAdded();
    } catch (err) {
      setError('Erro ao criar loja');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <h3 className="text-lg font-bold mb-4">Adicionar Nova Loja</h3>

      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-600 p-3 rounded-lg mb-4">
          {success}
          <div className="mt-2 text-sm">
            <strong>Email:</strong> {newStoreEmail}<br/>
            <strong>Senha:</strong> {newStorePassword}
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <input
          type="text"
          placeholder="Nome da nova loja"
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
  );
};