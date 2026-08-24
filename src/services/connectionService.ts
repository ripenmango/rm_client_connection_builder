/**
 * Client for rm_connection's `/api/connections` endpoints (see
 * rm_connection/api/{urls,views,serializers}.py, ConnectionViewSet).
 * Moved here verbatim from rm_workflow_client/src/services/
 * connectionService.ts as part of the Connections app extraction
 * (architecture doc Section 0.5) -- rm_workflow_client no longer owns
 * this file; it only calls the read-only list endpoint directly for its
 * node-config `connectionRef` dropdown (Section 24b), not this full CRUD
 * client.
 *
 * rm_connection is installed into rm_workflow_store as the root app --
 * mounted at "api/connections/" in rm_workflow_store/config/urls.py --
 * so this goes through the single generic `/api` -> :8000 proxy rule in
 * vite.config.ts like everything else.
 *
 * Deliberately absent, matching the backend by design (design doc §20):
 * there is no `getConnectionSecret`/`viewCredential` function here, and
 * never will be -- no endpoint returns decrypted credential material to
 * any client, ever.
 */

import { apiRequest } from '@/lib/apiClient';
import { Connection, ConnectionScope } from '@/types/connection';

const PREFIX = '/api/connections';

interface ConnectionDto {
  id: string;
  name: string;
  provider: string;
  connection_type: string;
  scope: ConnectionScope;
  status: Connection['status'];
  expires_at: string | null;
  last_validated_at: string | null;
  created_at: string;
  updated_at: string;
}

function toConnection(dto: ConnectionDto): Connection {
  return {
    id: dto.id,
    name: dto.name,
    provider: dto.provider,
    connectionType: dto.connection_type,
    scope: dto.scope,
    status: dto.status,
    expiresAt: dto.expires_at,
    lastValidatedAt: dto.last_validated_at,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
  };
}

export async function listConnections(): Promise<Connection[]> {
  const { data } = await apiRequest<ConnectionDto[]>(`${PREFIX}/`);
  return data.map(toConnection);
}

export async function createConnection(params: {
  name: string;
  provider: string;
  scope: ConnectionScope;
  credentialData: Record<string, unknown>;
}): Promise<Connection> {
  const { data } = await apiRequest<ConnectionDto>(`${PREFIX}/`, {
    method: 'POST',
    body: {
      name: params.name,
      provider: params.provider,
      scope: params.scope,
      credential_data: params.credentialData,
    },
  });
  return toConnection(data);
}

export async function updateConnection(
  id: string,
  params: { name?: string; scope?: ConnectionScope },
): Promise<Connection> {
  const { data } = await apiRequest<ConnectionDto>(`${PREFIX}/${id}/`, {
    method: 'PATCH',
    body: params,
  });
  return toConnection(data);
}

export async function deleteConnection(id: string): Promise<void> {
  await apiRequest(`${PREFIX}/${id}/`, { method: 'DELETE' });
}

// design doc §18/§12 -- rotation is audited separately from ordinary
// metadata edits, hence its own endpoint rather than PATCH accepting
// credential_data.
export async function rotateCredential(
  id: string,
  credentialData: Record<string, unknown>,
): Promise<Connection> {
  const { data } = await apiRequest<ConnectionDto>(`${PREFIX}/${id}/rotate-credential/`, {
    method: 'POST',
    body: { credential_data: credentialData },
  });
  return toConnection(data);
}

// Proves the decrypt round-trip succeeds today; per-provider "does the
// provider actually accept this credential" checks (e.g. Slack auth.test)
// are a backend TODO -- this call still updates `status`/
// `last_validated_at` either way.
export async function validateConnection(id: string): Promise<Connection> {
  const { data } = await apiRequest<ConnectionDto>(`${PREFIX}/${id}/validate/`, {
    method: 'POST',
  });
  return toConnection(data);
}
