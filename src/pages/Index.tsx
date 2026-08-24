import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useConnections } from '@/hooks/useConnections';
import { Connection } from '@/types/connection';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Plug, Plus, Trash2, RefreshCw, ShieldCheck, Loader2, KeyRound,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import ConnectionFormDialog from '@/components/connections/ConnectionFormDialog';
import RotateCredentialDialog from '@/components/connections/RotateCredentialDialog';

const statusConfig: Record<Connection['status'], { label: string; color: string }> = {
  created: { label: 'Created', color: 'bg-muted text-muted-foreground border-border' },
  active: { label: 'Active', color: 'bg-success/15 text-success border-success/30' },
  expired: { label: 'Expired', color: 'bg-warning/15 text-warning border-warning/30' },
  revoked: { label: 'Revoked', color: 'bg-destructive/15 text-destructive border-destructive/30' },
  error: { label: 'Error', color: 'bg-destructive/15 text-destructive border-destructive/30' },
};

const scopeLabel: Record<Connection['scope'], string> = {
  user: 'User',
  tenant: 'Tenant',
  system: 'System',
};

export default function Index() {
  const {
    connections, definitions, loading, error,
    createConnection, deleteConnection, rotateCredential, validateConnection,
  } = useConnections();
  const [searchParams, setSearchParams] = useSearchParams();
  const [formOpen, setFormOpen] = useState(false);
  const [rotateTarget, setRotateTarget] = useState<Connection | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Deep link from node config's "+ New connection" action (architecture
  // doc Section 0.5: `shell.navigateTo("connections", { query: { create:
  // "slack" } })`). Opens the create dialog pre-selected to that provider
  // -- see ConnectionFormDialog's defaultProvider prop. The param is
  // consumed once (stripped from the URL) so re-opening the dialog later
  // in the same session doesn't keep re-triggering the deep link.
  const deepLinkProvider = searchParams.get('create');
  useEffect(() => {
    if (deepLinkProvider) setFormOpen(true);
  }, [deepLinkProvider]);

  const closeForm = () => {
    setFormOpen(false);
    if (deepLinkProvider) {
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  };

  const pendingDeleteConnection = connections.find((c) => c.id === pendingDeleteId) ?? null;

  const handleValidate = async (connection: Connection) => {
    setBusyId(connection.id);
    try {
      await validateConnection(connection.id);
      toast.success(`${connection.name} validated`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Validation failed');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDeleteId) return;
    setBusyId(pendingDeleteId);
    try {
      await deleteConnection(pendingDeleteId);
      toast.success('Connection deleted');
      setPendingDeleteId(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete connection');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-5xl mx-auto flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading connections...
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Connections</h1>
          <p className="text-sm text-muted-foreground">
            {connections.length} {connections.length === 1 ? 'connection' : 'connections'} · credentials for
            workflow nodes to reuse across your workflows
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" /> New Connection
        </Button>
      </div>

      {error && (
        <div className="mb-4 px-3 py-2 rounded-md border border-destructive/30 bg-destructive/10 text-xs text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {connections.length === 0 && (
          <div className="md:col-span-2 flex flex-col items-center justify-center text-center py-16 border border-dashed border-border rounded-lg">
            <div className="p-3 rounded-full bg-muted mb-3">
              <Plug className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="text-sm font-medium text-foreground mb-1">No connections yet</h3>
            <p className="text-xs text-muted-foreground max-w-xs">
              Create a connection to give your workflow nodes secure access to Slack, an API, a database, and more.
            </p>
          </div>
        )}
        {connections.map((connection, i) => {
          const cfg = statusConfig[connection.status];
          const definitionKnown = definitions.some((d) => d.provider === connection.provider);
          return (
            <motion.div
              key={connection.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Plug className="w-4 h-4 text-muted-foreground" />
                      {connection.name}
                    </CardTitle>
                    <Badge className={`${cfg.color} border text-[10px]`}>{cfg.label}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap items-center gap-1.5 mb-3">
                    <Badge variant="outline" className="text-[10px] font-mono">{connection.provider}</Badge>
                    <Badge variant="outline" className="text-[10px]">{scopeLabel[connection.scope]}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    {connection.lastValidatedAt
                      ? `Last validated ${new Date(connection.lastValidatedAt).toLocaleString()}`
                      : 'Never validated'}
                    {connection.expiresAt && ` · Expires ${new Date(connection.expiresAt).toLocaleDateString()}`}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline" size="sm" className="h-7 gap-1.5 text-xs"
                      disabled={busyId === connection.id}
                      onClick={() => handleValidate(connection)}
                    >
                      {busyId === connection.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-3 h-3" />
                      )}
                      Validate
                    </Button>
                    <Button
                      variant="outline" size="sm" className="h-7 gap-1.5 text-xs"
                      disabled={!definitionKnown}
                      title={definitionKnown ? undefined : 'No known provider definition for this connection'}
                      onClick={() => setRotateTarget(connection)}
                    >
                      <RefreshCw className="w-3 h-3" /> Rotate
                    </Button>
                    <Button
                      variant="ghost" size="icon"
                      className="h-7 w-7 ml-auto text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      title="Delete connection"
                      onClick={() => setPendingDeleteId(connection.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <ConnectionFormDialog
        open={formOpen}
        definitions={definitions}
        onClose={closeForm}
        onCreate={createConnection}
        defaultProvider={deepLinkProvider ?? undefined}
      />

      <RotateCredentialDialog
        connection={rotateTarget}
        definitions={definitions}
        onClose={() => setRotateTarget(null)}
        onRotate={async (id, data) => {
          const result = await rotateCredential(id, data);
          toast.success('Credential rotated');
          return result;
        }}
      />

      <AlertDialog open={!!pendingDeleteId} onOpenChange={(open) => !open && setPendingDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <KeyRound className="w-4 h-4" /> Delete connection?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{pendingDeleteConnection?.name}" and its stored credential. Any
              workflow nodes referencing it will fail to resolve a connection at runtime. This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}
              disabled={busyId === pendingDeleteId}
            >
              {busyId === pendingDeleteId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
