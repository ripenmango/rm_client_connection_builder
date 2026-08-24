import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import * as authService from '@/services/authService';
import type { PersonaOption } from '@/services/authService';
import { decodeJwtPayload, isTokenExpired } from '@/lib/jwt';
import { saveSession, loadSession, clearSession, StoredSession } from '@/lib/tokenStorage';

export interface AuthUser {
  id: string;
  email: string;
  tenantId: string;
  personaId: number;
  personaName: string;
}

export type LoginOutcome =
  | { step: 'complete' }
  | { step: 'select_persona'; personas: PersonaOption[] };

export type SignupOutcome =
  | { step: 'signed_in' }
  | { step: 'verify_email' };

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string, personaId?: number) => Promise<LoginOutcome>;
  signup: (email: string, password: string) => Promise<SignupOutcome>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function sessionToUser(session: StoredSession): AuthUser {
  return {
    id: session.userId,
    email: session.email,
    tenantId: session.tenantId,
    personaId: session.personaId,
    personaName: session.personaName,
  };
}

function persistTokens(email: string, tokens: authService.TokenPair): AuthUser {
  const claims = decodeJwtPayload(tokens.access_token);
  const session: StoredSession = {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    tenantId: claims?.tenant ?? 'default',
    userId: claims?.sub ?? '',
    personaId: tokens.persona.id,
    personaName: tokens.persona.name,
    email,
  };
  saveSession(session);
  return sessionToUser(session);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = loadSession();
    if (session && !isTokenExpired(session.accessToken)) {
      setUser(sessionToUser(session));
    } else if (session) {
      clearSession();
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string, personaId?: number): Promise<LoginOutcome> => {
    const result = await authService.login({ email, password, personaId });
    if (result.step === 'select_persona') {
      return { step: 'select_persona', personas: result.personas };
    }
    setUser(persistTokens(email, result.tokens));
    return { step: 'complete' };
  }, []);

  const signup = useCallback(async (email: string, password: string): Promise<SignupOutcome> => {
    const result = await authService.signup({ email, password });
    if (result.emailVerificationRequired) {
      return { step: 'verify_email' };
    }
    const loginResult = await authService.login({ email, password });
    if (loginResult.step === 'complete') {
      setUser(persistTokens(email, loginResult.tokens));
    }
    return { step: 'signed_in' };
  }, []);

  const signOut = useCallback(async () => {
    const session = loadSession();
    try {
      await authService.logout(session?.refreshToken);
    } catch {
      // Best-effort -- clear the local session regardless of server response.
    }
    clearSession();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
