import { db } from './db';
import { enqueueSync, SyncTable } from './syncQueue';

export const SUPABASE_STORE_UUID = '5d368fe4-2e3e-4f7f-89a3-19aec125b55d';

export function resolveRemoteStoreId(storeId?: string | number | null): string {
  if (typeof storeId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(storeId)) {
    return storeId;
  }
  return SUPABASE_STORE_UUID;
}

export async function queueRemoteUpsert(params: {
  table: Extract<SyncTable, 'products' | 'customers' | 'sales' | 'cash_registers' | 'service_orders' | 'audit_logs'>;
  localId: string | number;
  storeId?: string | number | null;
  payload: Record<string, unknown>;
}) {
  const remoteStoreId = resolveRemoteStoreId(params.storeId);
  const recordUid = String(payload.remote_id ?? payload.uuid ?? params.localId);
  await enqueueSync({
    store_id: remoteStoreId,
    table: params.table,
    record_uid: recordUid,
    op: 'upsert',
    payload: {
      ...params.payload,
      store_id: remoteStoreId,
    },
  });
}
