import Dexie, { Table } from 'dexie';
import { Product, Inventory, Customer, Sale, SaleItem, CashRegister, CashTransaction, ServiceOrder, Store, User, AuditLog, TeamMember } from '../types';

export class PDVDatabase extends Dexie {
  stores!: Table<Store, number>;
  products!: Table<Product, number>;
  inventory!: Table<Inventory, number>;
  customers!: Table<Customer, number>;
  sales!: Table<Sale, number>;
  sale_items!: Table<SaleItem, number>;
  cash_registers!: Table<CashRegister, number>;
  cash_transactions!: Table<CashTransaction, number>;
  service_orders!: Table<ServiceOrder, number>;
  users!: Table<User, number>;
  audit_logs!: Table<AuditLog, number>;
  team_members!: Table<TeamMember, number>;

  constructor() {
    super('PDV_Database_v2');

    this.version(1).stores({
      stores: '++id, owner_email, is_active, created_at',
      products: '++id, store_id, sku, barcode, is_active',
      inventory: '++id, store_id, product_id',
      customers: '++id, store_id, is_active, created_at',
      sales: '++id, store_id, cashier_id, status, sync_status, created_at',
      sale_items: '++id, sale_id, product_id',
      cash_registers: '++id, store_id, status, opened_at',
      cash_transactions: '++id, cash_register_id, type, created_at',
      service_orders: '++id, store_id, status, priority, created_at',
      users: '++id, store_id, email, role, is_active',
      audit_logs: '++id, store_id, user_id, action, table, created_at',
    });
    this.version(2).stores({ team_members: '++id, store_id' });
    this.version(3).stores({
      sync_queue: '++id, store_id, table, status, created_at',
    });
  }
}

export const db = new PDVDatabase();

// Init default store if not exists
export const initDatabase = async () => {
  const count = await db.stores.count();
  if (count === 0) {
    await db.stores.add({
      name: 'Minha Loja',
      owner_email: 'admin@minhaloja.com',
      owner_password_hash: '',
      is_active: true,
      created_at: new Date().toISOString(),
    });
  }
};
