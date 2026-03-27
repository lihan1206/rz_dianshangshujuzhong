import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

type UserInfo = {
  id: number;
  username: string;
  full_name: string;
  role: string;
  store_code?: string | null;
};

type AuthCtx = {
  token: string;
  user: UserInfo | null;
  signIn: (token: string, user: UserInfo) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const nav = useNavigate();
  const [token, setToken] = useState(() => localStorage.getItem('ecom-token') || '');
  const [user, setUser] = useState<UserInfo | null>(() => {
    const raw = localStorage.getItem('ecom-user');
    return raw ? (JSON.parse(raw) as UserInfo) : null;
  });

  const value = useMemo<AuthCtx>(
    () => ({
      token,
      user,
      signIn(nextToken, nextUser) {
        localStorage.setItem('ecom-token', nextToken);
        localStorage.setItem('ecom-user', JSON.stringify(nextUser));
        setToken(nextToken);
        setUser(nextUser);
      },
      signOut() {
        localStorage.removeItem('ecom-token');
        localStorage.removeItem('ecom-user');
        setToken('');
        setUser(null);
        nav('/login', { replace: true });
      },
    }),
    [nav, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('认证上下文未初始化');
  }
  return ctx;
}

