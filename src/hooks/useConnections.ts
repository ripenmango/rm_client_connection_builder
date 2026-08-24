/**
 * Loads and mutates Connection Manager data for the Connections page.
 * Moved here verbatim from rm_workflow_client as part of the Connections
 * app extraction (architecture doc Section 0.5).
 */
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import * as connectionService from '@/services/connectionService';
import * as connectionDefinitionService from '@/services/connectionDefinitionService';
import { Connection, ConnectionDefinition, ConnectionScope } from '@/types/connection';

export function useConnections() {
  const { user } = useAuth();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [definitions, setDefinitions] = useState<ConnectionDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setConnections([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [conns, defs] = await Promise.all([
          connectionService.listConnections(),
          connectionDefinitionService.listConnectionDefinitions(),
        ]);
        if (!cancelled) {
          setConnections(conns);
          setDefinitions(defs);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load connections');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const createConnection = useCallback(
    async (params: { name: string; provider: string; scope: ConnectionScope; credentialData: Record<string, unknown> }) => {
      const connection = await connectionService.createConnection(params);
      setConnections((prev) => [connection, ...prev]);
      return connection;
    },
    [],
  );

  const deleteConnection = useCallback(async (id: string) => {
    await connectionService.deleteConnection(id);
    setConnections((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const rotateCredential = useCallback(async (id: string, credentialData: Record<string, unknown>) => {
    const connection = await connectionService.rotateCredential(id, credentialData);
    setConnections((prev) => prev.map((c) => (c.id === id ? connection : c)));
    return connection;
  }, []);

  const validateConnection = useCallback(async (id: string) => {
    const connection = await connectionService.validateConnection(id);
    setConnections((prev) => prev.map((c) => (c.id === id ? connection : c)));
    return connection;
  }, []);

  return {
    connections,
    definitions,
    loading,
    error,
    createConnection,
    deleteConnection,
    rotateCredential,
    validateConnection,
  };
}
