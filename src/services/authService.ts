/**
 * Client for rm_auth_tenant's auth endpoints. Identical to
 * rm_workflow_client's services/authService.ts -- duplicated, not shared
 * (no `@ripen/auth-client` package yet, architecture doc Section 7). Each
 * app that embeds via web-component (Section 0.3/0.5) needs its own
 * AuthProvider for the standalone-dev-mode case, even though in the
 * embedded/shell case the session is just read from the shared
 * localStorage key (tokenStorage.ts) the shell already wrote.
 */

import { apiRequest } from '@/lib/apiClient';

const PREFIX = '/api/rm_auth_tenant';

export interface PersonaOption {
  id: number;
  name: string;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  persona: PersonaOption;
}

export type LoginResult =
  | { step: 'complete'; tokens: TokenPair }
  | { step: 'select_persona'; personas: PersonaOption[] };

export async function login(params: {
  email: string;
  password: string;
  personaId?: number;
}): Promise<LoginResult> {
  const { data, meta } = await apiRequest<{ personas?: PersonaOption[] } & Partial<TokenPair>>(
    `${PREFIX}/login`,
    {
      method: 'POST',
      auth: false,
      body: {
        username: params.email,
        password: params.password,
        ...(params.personaId ? { persona_id: params.personaId } : {}),
      },
    },
  );

  if (meta.step === 'select_persona') {
    return { step: 'select_persona', personas: (data.personas ?? []) as PersonaOption[] };
  }
  return {
    step: 'complete',
    tokens: {
      access_token: data.access_token!,
      refresh_token: data.refresh_token!,
      persona: data.persona!,
    },
  };
}

export interface SignupResult {
  user: {
    id: number;
    username: string;
    email: string;
    is_active: boolean;
    is_email_verified: boolean;
  };
  emailVerificationRequired: boolean;
}

export async function signup(params: { email: string; password: string }): Promise<SignupResult> {
  const { data, meta } = await apiRequest<SignupResult['user']>(`${PREFIX}/signup`, {
    method: 'POST',
    auth: false,
    body: { email: params.email, password: params.password },
  });
  return {
    user: data,
    emailVerificationRequired: Boolean(meta.email_verification_required),
  };
}

export async function refresh(refreshToken: string): Promise<TokenPair> {
  const { data } = await apiRequest<TokenPair>(`${PREFIX}/refresh`, {
    method: 'POST',
    auth: false,
    body: { refresh_token: refreshToken },
  });
  return data;
}

export async function logout(refreshToken?: string): Promise<void> {
  await apiRequest(`${PREFIX}/logout`, {
    method: 'POST',
    body: refreshToken ? { refresh_token: refreshToken } : {},
  });
}
