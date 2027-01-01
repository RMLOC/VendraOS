import { db } from './db';

export type SyncTable =
  | 'products'
  | 'customers'
  | 'sales'
  | 'cash_registers'
  | 'service_orders'
  | 'audit_logs';

export type SyncOp = 'upsert' | 'delete';

export async function enqueueSync(params: {
  store_id: string;
  table: SyncTable;
  record_uid: string;
  op: SyncOp;
  payload?: Record<string, unknown> | null;
}) {
  if (!params.store_id || !params.record_uid) return;

  const now = new Date().toISOString();
  const existing = await db.sync_queue
    .where('status')
    .equals('pending')
    .filter(
      item =>
        item.store_id === params.store_id &&
        item.table === params.table &&
        item.record_uid === params.record_uid
    )
    .first();

  if (existing) {
    await db.sync_queue.update(existing.id, {
      op: params.op,
      payload: params.payload ?? null,
      updated_at: now,
    });
    return;
  }

  await db.sync_queue.add({
    store_id: params.store_id,
    table: params.table,
    record_uid: params.record_uid,
    op: params.op,
    payload: params.payload ?? null,
    status: 'pending',
    attempts: 0,
    last_error: null,
    created_at: now,
    updated_at: now,
  });
}
