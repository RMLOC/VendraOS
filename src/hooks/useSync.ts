import { useEffect, useState } from 'react';
import { db } from '../lib/db';

export const useSync = () => {
  const [pendingCount, setPendingCount] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'completed' | 'error'>('idle');

  useEffect(() => {
    const checkPending = async () => {
      const count = await db.sales.where('sync_status').equals('pending').count();
      setPendingCount(count);
    };

    checkPending();

    const interval = setInterval(checkPending, 5000);

    const handleOnline = () => {
      setIsOnline(true);
      syncPending();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const syncPending = async () => {
    if (!navigator.onLine) return;

    const pendingSales = await db.sales.where('sync_status').equals('pending').toArray();

    if (pendingSales.length === 0) return;

    setSyncStatus('syncing');

    try {
      // In production, this would sync with a backend API
      // For now, we simulate successful sync
      for (const sale of pendingSales) {
        await db.sales.update(sale.id!, {
          sync_status: 'synced',
          synced_at: new Date().toISOString(),
        });
      }

      setSyncStatus('completed');
      setPendingCount(0);
    } catch (error) {
      console.error('Sync error:', error);
      setSyncStatus('error');
    } finally {
      setTimeout(() => setSyncStatus('idle'), 2000);
    }
  };

  return {
    pendingCount,
    isOnline,
    syncStatus,
    syncPending,
  };
};

export default useSync;