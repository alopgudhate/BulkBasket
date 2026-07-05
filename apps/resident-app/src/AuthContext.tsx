import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { FlatMappingStatus } from '@bulkbasket/shared-types';
import { clearToken, getToken, setToken as persistToken } from './api';

interface AuthState {
  isLoading: boolean;
  token: string | null;
  flatMappingStatus: FlatMappingStatus | null;
  signIn: (token: string, flatMappingStatus: FlatMappingStatus) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [flatMappingStatus, setFlatMappingStatus] = useState<FlatMappingStatus | null>(null);

  useEffect(() => {
    getToken().then((stored) => {
      setToken(stored);
      setIsLoading(false);
    });
  }, []);

  async function signIn(newToken: string, status: FlatMappingStatus) {
    await persistToken(newToken);
    setToken(newToken);
    setFlatMappingStatus(status);
  }

  async function signOut() {
    await clearToken();
    setToken(null);
    setFlatMappingStatus(null);
  }

  return (
    <AuthContext.Provider value={{ isLoading, token, flatMappingStatus, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
