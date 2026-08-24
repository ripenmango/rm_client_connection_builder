/**
 * Thin fetch wrapper shared by every backend service under `/api/*`.
 * Identical contract to rm_workflow_client's apiClient.ts (same envelope
 * shape, same Bearer token convention) -- duplicated here rather than
 * shared as a package per architecture doc Section 24a (kept app-local,
 * not extracted).
 *
 * Every response follows one envelope shape (see drf_base_app renderers.py):
 *   success: { success: true, data: {...}, meta: {...} }
 *   error:   { success: false, error: { code, message, details }, status_code, ... }
 */

import { getAccessToken } from './tokenStorage';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

/**
 * Fires on any authenticated request that comes back 401. Standalone
 * build: unset, 401s surface as thrown ApiErrors. Embedded build:
 * web-component-entry.tsx registers a handler that calls
 * `context.auth.onSessionExpired?.()` (RipenAppContext, rm_client_core's
 * app-contract.ts) so the shell's login gate takes over.
 */
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

export interface ApiErrorDetail {
  field: string | null;
  message: string;
  code?: string | null;
}

export class ApiError extends Error {
  code: string;
  details: ApiErrorDetail[];
  status: number;

  constructor(message: string, code: string, details: ApiErrorDetail[], status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.details = details;
    this.status = status;
  }
}

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Attach `Authorization: Bearer <token>`. Default true -- pass false for
   * public endpoints (login, signup, refresh, verify-email). */
  auth?: boolean;
}

export interface ApiResult<T> {
  data: T;
  meta: Record<string, unknown>;
}

export async function apiRequest<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiResult<T>> {
  const { method = 'GET', body, auth = true } = options;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection.', 'NETWORK_ERROR', [], 0);
  }

  let payload: { success: boolean; data?: T; meta?: Record<string, unknown>; error?: { code: string; message: string; details?: ApiErrorDetail[] } } | null = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!payload || payload.success !== true) {
    const err = payload?.error ?? { code: 'UNKNOWN', message: 'Something went wrong.', details: [] };
    if (auth && response.status === 401) {
      onUnauthorized?.();
    }
    throw new ApiError(err.message, err.code, err.details ?? [], response.status);
  }

  return { data: payload.data as T, meta: payload.meta ?? {} };
}
