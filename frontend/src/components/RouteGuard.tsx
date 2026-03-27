import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from '../store/auth';

export function RouteGuard({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const where = useLocation();
  if (!token) {
    return <Navigate to="/login" replace state={{ from: where.pathname }} />;
  }
  return <>{children}</>;
}

