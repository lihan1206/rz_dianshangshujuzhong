import { Navigate, Route, Routes } from 'react-router-dom';

import { AppErrorBoundary } from './components/AppErrorBoundary';
import { RouteGuard } from './components/RouteGuard';
import { MainShell } from './layouts/MainShell';
import { DashboardPage } from './pages/DashboardPage';
import { ImportsPage } from './pages/ImportsPage';
import { LoginPage } from './pages/LoginPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProductsPage } from './pages/ProductsPage';

export default function App() {
  return (
    <AppErrorBoundary>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <RouteGuard>
              <MainShell />
            </RouteGuard>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="imports" element={<ImportsPage />} />
        </Route>
      </Routes>
    </AppErrorBoundary>
  );
}

