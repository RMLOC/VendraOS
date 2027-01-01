import React from 'react';
import { POSFeature } from '../features/pos/POSFeature';
import { CashFeature } from '../features/cash/CashFeature';
import { InventoryFeature } from '../features/inventory/InventoryFeature';
import { DashboardFeature } from '../features/dashboard/DashboardFeature';
import { OrdersPage } from '../pages/OrdersPage';
import { CustomersPage } from '../pages/CustomersPage';
import { SalesHistoryPage } from '../pages/SalesHistoryPage';
import { ReportsPage } from '../pages/ReportsPage';

export interface RouteConfig {
  path: string;
  name: string;
  component: React.ComponentType;
  icon: string;
  roles: string[];
  order: number;
}

export const ROUTES: RouteConfig[] = [
  {
    path: '/pdv',
    name: 'PDV - Balcão',
    component: POSFeature,
    icon: '🛒',
    roles: ['platform_admin', 'manager', 'cashier'],
    order: 1,
  },
  {
    path: '/caixa',
    name: 'Caixa',
    component: CashFeature,
    icon: '💵',
    roles: ['platform_admin', 'manager', 'cashier'],
    order: 2,
  },
  {
    path: '/estoque',
    name: 'Estoque',
    component: InventoryFeature,
    icon: '📦',
    roles: ['platform_admin', 'manager'],
    order: 3,
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: DashboardFeature,
    icon: '📊',
    roles: ['platform_admin', 'manager'],
    order: 4,
  },
  {
    path: '/ordens',
    name: 'Ordens de Serviço',
    component: OrdersPage,
    icon: '🔧',
    roles: ['platform_admin', 'manager', 'technician'],
    order: 5,
  },
  {
    path: '/clientes',
    name: 'Clientes',
    component: CustomersPage,
    icon: '👥',
    roles: ['platform_admin', 'manager'],
    order: 6,
  },
  {
    path: '/financeiro',
    name: 'Financeiro',
    component: CashFeature,
    icon: '💰',
    roles: ['platform_admin', 'manager'],
    order: 7,
  },
  {
    path: '/relatorios',
    name: 'Relatórios',
    component: ReportsPage,
    icon: '📈',
    roles: ['platform_admin', 'manager'],
    order: 8,
  },
  {
    path: '/configuracoes',
    name: 'Configurações',
    component: PlaceholderFeature,
    icon: '⚙️',
    roles: ['platform_admin'],
    order: 9,
  },
];

// Placeholder components for features not yet implemented
function PlaceholderFeature() { return (
  <div className="p-6">
    <h1 className="text-2xl font-bold mb-4">Em desenvolvimento...</h1>
    <p className="opacity-60">Esta funcionalidade será implementada em breve.</p>
  </div>
); }

export default ROUTES;
