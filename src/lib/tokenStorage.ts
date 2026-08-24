/**
 * Session persistence for the rm_auth_tenant token pair. Same storage key
 * and shape as rm_workflow_client's lib/tokenStorage.ts on purpose --
 * platform-scoped ("ripen_platform..."), not app-scoped: the Ripen shell
 * (rm_client_core) owns login and writes a session in this exact
 * shape/key. When this app runs embedded (web-component-entry.tsx), its
 * own AuthProvider picks that session up on mount with no extra wiring,
 * since it's reading the same key the shell already wrote to.
 */

const STORAGE_KEY = 'ripen_platform.auth_session';

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  tenantId: string;
  userId: string;
  personaId: number;
  personaName: string;
  email: string;
}

export function saveSession(session: StoredSession): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function loadSession(): StoredSession | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function getAccessToken(): string | null {
  return loadSession()?.accessToken ?? null;
}
