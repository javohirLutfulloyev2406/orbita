import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { request, UNAUTHORIZED_EVENT } from '@/services/storage';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  pictureUrl: string | null;
  lastLoginAt: string | null;
}

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthCtx {
  status: AuthStatus;
  user: AuthUser | null;
  /** Full-page redirect into Google's OAuth2 flow — not a fetch, a real navigation. */
  login: () => void;
  /** Email + password registration — creates the account and signs it in. */
  register: (email: string, password: string, confirmPassword: string) => Promise<void>;
  /** Email + password sign-in — the fallback when Google OAuth is unavailable. */
  loginWithPassword: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);

  const refresh = useCallback(async () => {
    try {
      const me = await request<AuthUser>('/auth/me');
      setUser(me);
      setStatus('authenticated');
    } catch {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onUnauthorized = () => { setUser(null); setStatus('unauthenticated'); };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [refresh]);

  const login = useCallback(() => {
    window.location.assign('/oauth2/authorization/google');
  }, []);

  // Both register() and login() return the same CurrentUserResponse shape
  // Google sign-in resolves to via /auth/me — set state directly from it
  // rather than making a redundant follow-up /auth/me call.
  const register = useCallback(async (email: string, password: string, confirmPassword: string) => {
    const created = await request<AuthUser>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, confirmPassword }),
    });
    setUser(created);
    setStatus('authenticated');
  }, []);

  const loginWithPassword = useCallback(async (email: string, password: string) => {
    const logged = await request<AuthUser>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setUser(logged);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    try {
      await request<void>('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  return <Ctx.Provider value={{ status, user, login, register, loginWithPassword, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth must be used inside AuthProvider');
  return c;
}
