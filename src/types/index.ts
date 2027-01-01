export interface Store {
  id?: number;
  name: string;
  owner_email: string;
  owner_password_hash: string;
  is_active: boolean;
  created_at: string;
  api_key?: string;
}

export interface User {
  id?: number;
  store_id: number;
  name: string;
  email: string;
  role: 'owner' | 'manager' | 'cashier';
  password_hash?: string;
  is_active: boolean;
  created_at: string;
}

export interface Product {
  id?: number;
  store_id: number;
  sku: string;
  name: string;
  barcode?: string;
  category?: string;
  description?: string;
  cost_price: number;
  sale_price: number;
  min_stock: number;
  is_active: boolean;
  created_at: string;
}

export interface Inventory {
  id?: number;
  store_id: number;
  product_id: number;
  quantity: number;
  reserved: number;
  last_movement_at: string;
}

export interface Customer {
  id?: number;
  store_id: number;
  name: string;
  email?: string;
  phone?: string;
  document?: string;
  document_type?: 'cpf' | 'cnpj';
  address?: string;
  city?: string;
  state?: string;
  notes?: string;
  zip_code?: string;
  is_active: boolean;
  created_at: string;
}

export interface Sale {
  id?: number;
  store_id: number;
  cashier_id: number;
  customer_id?: number;
  customer_name?: string;
  cash_register_id?: number;
  cancelled_at?: string;
  subtotal: number;
  discount: number;
  total: number;
  discount_percentage?: number;
  change_amount?: number;
  status: 'pending' | 'completed' | 'cancelled';
  payment_method?: 'cash' | 'pix' | 'credit' | 'installment' | 'debit';
  created_at: string;
  synced_at?: string;
  sync_status: 'pending' | 'synced' | 'failed';
}

export interface SaleItem {
  id?: number;
  sale_id: number;
  product_id?: number;
  quantity: number;
  unit_price: number;
  discount: number;
  total?: number;
  description?: string;
  sku?: string;
  name?: string;
}

export interface CashRegister {
  id?: number;
  store_id: number;
  opened_by: number;
  opening_balance: number;
  closing_balance?: number;
  opened_at: string;
  closed_at?: string;
  status: 'open' | 'closed' | 'canceled';
}

export interface CashTransaction {
  id?: number;
  cash_register_id: number;
  sale_id?: number;
  order_id?: number;
  type: 'opening' | 'sale' | 'withdrawal' | 'deposit';
  amount: number;
  description: string;
  created_at: string;
}

export interface ServiceOrder {
  id?: number;
  store_id: number;
  customer_id?: number;
  product_sku?: string;
  description?: string;
  quantity?: number;
  unit_price?: number;
  total?: number;
  customer_name?: string;
  phone?: string;
  equipment?: string;
  serial_number?: string;
  accessories?: string;
  entry_state?: string;
  reported_problem?: string;
  diagnosis?: string;
  service_provided?: string;
  budget?: number;
  estimated_delivery?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  notes: string;
  created_by?: number;
  created_at: string;
  completed_at?: string;
  paid_at?: string;
  payment_method?: NonNullable<Sale['payment_method']>;
  cash_register_id?: number;
  revenue_events?: {at: string; amount: number}[];
  payment_events?: {at: string; amount: number}[];
}

export interface AuditLog {
  id?: number;
  store_id: number;
  user_id: number;
  action: string;
  table: string;
  record_id: string;
  old_values?: string;
  new_values?: string;
  created_at: string;
}

export interface TeamMember {
  id?: number;
  store_id: number;
  name: string;
  job: string;
  email?: string;
  phone?: string;
  notes?: string;
  active: boolean;
  created_at: string;
}
