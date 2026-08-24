/**
 * Client for the ConnectionDefinition catalog (design doc §4). Backed by
 * src/data/mockConnectionDefinitions.ts for now -- rm_connection_manager's
 * definitions app is Django admin-managed only today, with no
 * `GET /connection-definitions` HTTP endpoint yet.
 *
 * Kept async on purpose: when a real endpoint ships, only the body of
 * listConnectionDefinitions() changes (mock array -> apiRequest call),
 * every caller (ConnectionFormDialog.tsx, useConnections.ts) stays the same.
 */
import { mockConnectionDefinitions } from '@/data/mockConnectionDefinitions';
import { ConnectionDefinition } from '@/types/connection';

export async function listConnectionDefinitions(): Promise<ConnectionDefinition[]> {
  return mockConnectionDefinitions.filter((d) => d.isActive);
}

export async function getConnectionDefinition(provider: string): Promise<ConnectionDefinition | undefined> {
  const definitions = await listConnectionDefinitions();
  return definitions.find((d) => d.provider === provider);
}
