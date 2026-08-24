/**
 * Minimal, non-verifying JWT payload reader. Identical to
 * rm_workflow_client's lib/jwt.ts -- rm_auth_tenant signs tokens
 * server-side (HS256); the frontend only reads claims for session
 * bookkeeping, never verifies the signature.
 */

export interface JwtClaims {
  sub?: string;
  tenant?: string;
  persona?: string;
  exp?: number;
  iat?: number;
  ver?: number;
  token_type?: string;
  [key: string]: unknown;
}

export function decodeJwtPayload(token: string): JwtClaims | null {
  try {
    const [, payload] = token.split('.');
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    return JSON.parse(json) as JwtClaims;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const claims = decodeJwtPayload(token);
  if (!claims?.exp) return true;
  return Date.now() >= claims.exp * 1000;
}
