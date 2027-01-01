import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { db } from '../lib/db';
import { hashPassword, verifyPassword } from '../lib/crypto';
import { User, Store } from '../types';

interface AuthContextType {
  user?: User;
  store?: Store;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  register: (storeName: string, email: string, password: string) => Promise<boolean>;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | undefined>(undefined);
  const [store, setStore] = useState<Store | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSession = async () => {
      const storedUser = localStorage.getItem('pdv_user');

      if (storedUser) {
        try {
          const parsedUser: User = JSON.parse(storedUser);
          const dbUser = await db.users.get(parsedUser.id as number);
          if (dbUser) {
            const dbStore = await db.stores.get(Number(dbUser.store_id));
            if (dbStore && dbStore.is_active) {
              setUser(dbUser);
              setStore(dbStore);
              localStorage.setItem('pdv_store', JSON.stringify(dbStore));
            }
          }
        } catch {}
      }
      setLoading(false);
    };

    loadSession();
  }, []);

  const register = async (storeName: string, email: string, password: string): Promise<boolean> => {
    try {
      const existingStore = await db.stores.where('owner_email').equals(email).first();
      if (existingStore) {
        throw new Error('Email já cadastrado');
      }
      const passwordHash = await hashPassword(password);

      const newStore: Store = {
        name: storeName,
        owner_email: email,
        owner_password_hash: passwordHash,
        is_active: true,
        created_at: new Date().toISOString(),
        api_key: crypto.randomUUID(),
      };

      const storeId = await db.stores.add(newStore);

      const newUser: User = {
        store_id: storeId,
        name: 'Proprietário',
        email: email,
        role: 'owner',
        password_hash: passwordHash,
        is_active: true,
        created_at: new Date().toISOString(),
      };

      await db.users.add(newUser);

      return true;
    } catch (error) {
      console.error('Erro no registro:', error);
      return false;
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const foundUser =
        (await db.users.where('email').equals(normalizedEmail).first()) ??
        (await db.users.toArray()).find(u => (u.email || '').toLowerCase() === normalizedEmail);
      if (!foundUser || foundUser.is_active === false) return false;

      const foundStore = await db.stores.get(Number(foundUser.store_id));
      if (!foundStore || !foundStore.is_active) return false;

      const isValid = await verifyPassword(password, foundUser.password_hash || '');
      if (!isValid) return false;

      setUser(foundUser);
      setStore(foundStore);
      localStorage.setItem('pdv_user', JSON.stringify(foundUser));
      localStorage.setItem('pdv_store', JSON.stringify(foundStore));

      return true;
    } catch (error) {
      console.error('Erro no login:', error);
      return false;
    }
  };

  const logout = () => {
    setUser(undefined);
    setStore(undefined);
    localStorage.removeItem('pdv_user');
    localStorage.removeItem('pdv_store');
  };

  return (
    <AuthContext.Provider value={{ user, store, login, logout, register, isAuthenticated: !!user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};