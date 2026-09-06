import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useConnections } from '@/hooks/useConnections';
import { Connection } from '@/types/connection';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Plug, Plus, Trash2, RefreshCw, ShieldCheck, Loader2, KeyRound,
} from 'lucide-react';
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

// Mirrors rm_workflow_client's Workflows.tsx and rm-form-builder's
// routes/index.tsx list page 1:1 (header bar, empty state, row-list) so
// this app feels like the same product when tabbed between in the shell.
// See those files for the pattern this follows -- do not reintroduce the
// old Card-grid layout here.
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
      <div className="h-full bg-muted/30 flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading connections...
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-muted/30">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-6 py-4">
          <Plug className="size-5 text-primary" />
          <div>
            <h1 className="text-base font-semibold tracking-tight">Connections</h1>
            <p className="text-xs text-muted-foreground">
              {connections.length} {connections.length === 1 ? 'connection' : 'connections'} · credentials for
              workflow nodes to reuse across your workflows
            </p>
          </div>
          <div className="flex-1" />
          <Button onClick={() => setFormOpen(true)} className="bg-black text-white hover:bg-black/90">
            <Plus className="size-4" /> New Connection
          </Button>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-4 px-6 py-8">
        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        {connections.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card p-12 text-center">
            <h2 className="text-sm font-semibold">No connections yet</h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
              Create a connection to give your workflow nodes secure access to Slack, an API, a database, and more.
            </p>
            <Button className="mt-4 bg-black text-white hover:bg-black/90" onClick={() => setFormOpen(true)}>
              <Plus className="size-4" /> Create your first connection
            </Button>
          </div>
        ) : (
          <ul className="grid gap-3">
            {connections.map((connection) => {
              const cfg = statusConfig[connection.status];
              const definitionKnown = definitions.some((d) => d.provider === connection.provider);
              return (
                <li
                  key={connection.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-semibold">{connection.name}</p>
                      <Badge className={`${cfg.color} border text-[10px]`}>{cfg.label}</Badge>
                      <Badge variant="outline" className="text-[10px] font-mono">{connection.provider}</Badge>
                      <Badge variant="outline" className="text-[10px]">{scopeLabel[connection.scope]}</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {connection.lastValidatedAt
                        ? `Last validated ${new Date(connection.lastValidatedAt).toLocaleString()}`
                        : 'Never validated'}
                      {connection.expiresAt && ` · Expires ${new Date(connection.expiresAt).toLocaleDateString()}`}
                    </p>
                  </div>
                  <Button
                    size="sm" variant="outline" className="h-7 gap-1.5 text-xs"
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
                    size="sm" variant="outline" className="h-7 gap-1.5 text-xs"
                    disabled={!definitionKnown}
                    title={definitionKnown ? undefined : 'No known provider definition for this connection'}
                    onClick={() => setRotateTarget(connection)}
                  >
                    <RefreshCw className="w-3 h-3" /> Rotate
                  </Button>
                  <Button
                    size="icon" variant="ghost"
                    aria-label="Delete connection"
                    className="text-destructive"
                    onClick={() => setPendingDeleteId(connection.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </main>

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
