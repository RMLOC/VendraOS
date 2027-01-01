import React, { useState, useEffect } from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { LoginPage } from './pages/LoginPage';
import { LegalPage } from './pages/LegalPage';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { POSPage } from './pages/POSPage';
import { CashPage } from './pages/CashPage';
import { InventoryPage } from './pages/InventoryPage';
import { OrdersPage } from './pages/OrdersPage';
import { CustomersPage } from './pages/CustomersPage';
import { ReportsPage } from './pages/ReportsPage';
import { FinancePage } from './pages/FinancePage';
import { SalesHistoryPage } from './pages/SalesHistoryPage';
import { initDatabase } from './lib/db';
import { SettingsPage } from './pages/SettingsPage';
import { SuperAdminStoresPage, isSuperAdminUser } from './pages/SuperAdminStoresPage';
import './index.css';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

const MainApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { store } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Sync tab with URL
  useEffect(() => {
    const path = location.pathname;
    const tabMap: Record<string, string> = {
      '/dashboard': 'dashboard',
      '/pdv': 'pos',
      '/caixa': 'caixa',
      '/estoque': 'estoque',
      '/ordens': 'orders',
      '/clientes': 'customers',
      '/relatorios': 'reports',
      '/financeiro': 'finance',
      '/vendas': 'sales',
      '/admin/lojas': 'superadmin',
    };
    const newTab = path === '/configuracoes/equipe' ? 'team' : path.startsWith('/configuracoes') ? 'settings' : tabMap[path] || 'dashboard';
    setActiveTab(newTab);
  }, [location.pathname]);

  const handleTabChange = (tab: string) => {
    const routes: Record<string, string> = {
      dashboard: '/dashboard',
      pos: '/pdv',
      caixa: '/caixa',
      estoque: '/estoque',
      orders: '/ordens',
      customers: '/clientes',
      reports: '/relatorios',
      finance: '/financeiro',
      sales: '/vendas',
      settings: '/configuracoes',
      team: '/configuracoes/equipe',
      superadmin: '/admin/lojas',
    };
    navigate(routes[tab] || '/dashboard');
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable)) return;
      switch (e.key) {
        case 'F2': e.preventDefault(); navigate('/pdv'); break;
        case 'F3': e.preventDefault(); navigate('/caixa'); break;
        case 'F4': e.preventDefault(); navigate('/estoque'); break;
        case 'F5': e.preventDefault(); navigate('/dashboard'); break;
        case 'F6': e.preventDefault(); navigate('/ordens'); break;
        case 'F7': e.preventDefault(); navigate('/clientes'); break;
        case 'F8': e.preventDefault(); navigate('/vendas'); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardPage />;
      case 'pos': return <POSPage />;
      case 'caixa': return <CashPage />;
      case 'estoque': return <InventoryPage />;
      case 'orders': return <OrdersPage />;
      case 'customers': return <CustomersPage />;
      case 'reports': return <ReportsPage />;
      case 'finance': return <FinancePage />;
      case 'sales': return <SalesHistoryPage />;
      case 'settings':
      case 'team': return <SettingsPage />;
      case 'superadmin': return <SuperAdminStoresPage />;
      default: return <DashboardPage />;
    }
  };

  return (
    <Layout activeTab={activeTab} setActiveTab={handleTabChange}>
      {renderContent()}
    </Layout>
  );
};

function App() {
  const Router = window.location.protocol === 'file:' ? HashRouter : BrowserRouter;
  useEffect(() => {
    initDatabase();
  }, []);

  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/termos" element={<LegalPage initialTab="termos" />} />
          <Route path="/privacidade" element={<LegalPage initialTab="privacidade" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          } />
          <Route path="/pdv" element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          } />
          <Route path="/caixa" element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          } />
          <Route path="/estoque" element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          } />
          <Route path="/ordens" element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          } />
          <Route path="/clientes" element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          } />
          <Route path="/relatorios" element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          } />
          <Route path="/financeiro" element={<ProtectedRoute><MainApp /></ProtectedRoute>} />
          <Route path="/vendas" element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          } />
          <Route path="/configuracoes/*" element={<ProtectedRoute><MainApp /></ProtectedRoute>} />
          <Route path="/admin/lojas" element={<ProtectedRoute><MainApp /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
