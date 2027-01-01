import { useCallback, useEffect, useState } from 'react';
import { db } from '../lib/db';
import { supabase } from '../lib/supabase';

export type SyncStatus = 'idle' | 'syncing' | 'completed' | 'error';

export const useSync = () => {
  const [pendingCount, setPendingCount] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastError, setLastError] = useState<string | null>(null);

  const checkPending = useCallback(async () => {
    try {
      const queuePending = await db.sync_queue
        .where('status')
        .anyOf('pending', 'error')
        .count();
      const salesPending = await db.sales
        .where('sync_status')
        .equals('pending')
        .count();
      setPendingCount(queuePending + salesPending);
    } catch {
      setPendingCount(0);
    }
  }, []);

  const syncPending = useCallback(async () => {
    if (!navigator.onLine) return;

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return;

    const queueItems = await db.sync_queue
      .where('status')
      .anyOf('pending', 'error')
      .toArray();

    if (queueItems.length === 0) {
      await checkPending();
      return;
    }

    setSyncStatus('syncing');
    setLastError(null);
    let hadError = false;

    for (const item of queueItems) {
      try {
        if (item.op === 'delete') {
          const { error } = await supabase
            .from(item.table)
            .delete()
            .eq('id', item.record_uid)
            .eq('store_id', item.store_id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from(item.table)
            .upsert(item.payload, { onConflict: 'id' });
          if (error) throw error;
        }

        await db.sync_queue.update(item.id, {
          status: 'synced',
          updated_at: new Date().toISOString(),
          last_error: null,
        });
      } catch (err: any) {
        hadError = true;
        const msg = err?.message || 'Erro ao sincronizar item';
        setLastError(msg);
        await db.sync_queue.update(item.id, {
          status: 'error',
          attempts: (item.attempts || 0) + 1,
          last_error: msg,
          updated_at: new Date().toISOString(),
        });
      }
    }

    await checkPending();
    setSyncStatus(hadError ? 'error' : 'completed');
    setTimeout(() => setSyncStatus('idle'), 2500);
  }, [checkPending]);

  useEffect(() => {
    checkPending();
    const interval = setInterval(checkPending, 5000);

    const handleOnline = () => {
      setIsOnline(true);
      syncPending();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [checkPending, syncPending]);

  return { pendingCount, isOnline, syncStatus, lastError, syncPending };
};

export default useSync;
