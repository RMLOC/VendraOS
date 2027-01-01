export const APP_NAME = 'PDV Pro';
export const APP_VERSION = '1.0.0';
export const DEFAULT_TENANT = 'default-tenant';
export const DEFAULT_STORE_ID = 'store-01';

export const APP_ROUTES = {
  LOGIN: '/',
  DASHBOARD: '/dashboard',
  POS: '/pdv',
  CASH: '/caixa',
  INVENTORY: '/estoque',
  ORDERS: '/ordens',
  CUSTOMERS: '/clientes',
  FINANCE: '/financeiro',
  REPORTS: '/relatorios',
  SETTINGS: '/configuracoes',
} as const;

export const USER_ROLES = {
  OWNER: 'owner',
  MANAGER: 'manager',
  CASHIER: 'cashier',
} as const;

export const PERMISSIONS = {
  POS: ['owner', 'manager', 'cashier'],
  CASH: ['owner', 'manager', 'cashier'],
  INVENTORY: ['owner', 'manager'],
  ORDERS: ['owner', 'manager', 'cashier'],
  CUSTOMERS: ['owner', 'manager'],
  FINANCE: ['owner', 'manager'],
  REPORTS: ['owner', 'manager'],
  SETTINGS: ['owner'],
} as const;

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Dinheiro' },
  { value: 'pix', label: 'PIX/Cartão' },
  { value: 'credit', label: 'Crédito' },
  { value: 'installment', label: 'Parcelado' },
  { value: 'debit', label: 'Débito' },
] as const;

export const SYNC_CONFIG = {
  INTERVAL: 30000, // 30 seconds
  BATCH_SIZE: 100,
  MAX_RETRIES: 3,
  RETRY_DELAY: 5000,
} as const;

export const PRINT_CONFIG = {
  RECEIPT_WIDTH: 80, // mm
  COPIES: 1,
  FEED_LINES: 3,
} as const;