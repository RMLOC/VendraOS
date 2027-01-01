export const APP_NAME = 'PDV Pro';
export const APP_VERSION = '1.0.0';
export const DEFAULT_TENANT = 'default-tenant';
export const DEFAULT_STORE_ID = 'store-01';

export const ROUTES = {
  LOGIN: '/',
  DASHBOARD: '/dashboard',
  PDV: '/pdv',
  CAIXA: '/caixa',
  ESTOQUE: '/estoque',
  ORDENES: '/ordens',
  CLIENTES: '/clientes',
  RELATORIOS: '/relatorios',
} as const;

export const KEYWORDS = {
  F2: 'PDV',
  F3: 'Caixa',
  F4: 'Estoque',
  F5: 'Dashboard',
  F6: 'Ordens',
  F7: 'Clientes',
} as const;

export const ROLES = {
  OWNER: 'owner',
  MANAGER: 'manager',
  CASHIER: 'cashier',
} as const;