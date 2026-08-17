import { createContext, useContext, useCallback, useState, type ReactNode } from 'react';
import type { Role, Session } from '../types/payment';
import { SESSION_KEY, storageGet, storageSet, storageRemove } from '../utils/storage';

interface AuthContextValue {
  session: Session | null;
  login: (session: Session) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): Session | null {
  try {
    const data = storageGet(SESSION_KEY);
    return data ? (JSON.parse(data) as Session) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(readSession);

  const login = useCallback((next: Session) => {
    setSession(next);
    storageSet(SESSION_KEY, JSON.stringify(next));
  }, []);

  const logout = useCallback(() => {
    setSession(null);
    storageRemove(SESSION_KEY);
  }, []);

  return <AuthContext.Provider value={{ session, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export type { Role };
