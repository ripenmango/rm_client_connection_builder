/**
 * "New Connection" dialog: pick a provider (ConnectionDefinition), name the
 * connection, choose a scope, then fill in the provider's credential fields
 * -- rendered with PropertyFieldRenderer via
 * connectionSchemaToPropertiesSchema (see that file's docstring). Moved
 * here verbatim from rm_workflow_client as part of the Connections app
 * extraction (architecture doc Section 0.5), with the renderer import path
 * updated (this app doesn't have a "workflow" subfolder).
 */
import { useEffect, useMemo, useState } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import PropertyFieldRenderer from '@/components/PropertyFieldRenderer';
import { validateProperties, initialPropertyValues } from '@/lib/property-validation';
import { connectionSchemaToPropertiesSchema } from '@/lib/connection-schema';
import { ConnectionDefinition, ConnectionScope } from '@/types/connection';

interface Props {
  open: boolean;
  definitions: ConnectionDefinition[];
  onClose: () => void;
  onCreate: (params: {
    name: string;
    provider: string;
    scope: ConnectionScope;
    credentialData: Record<string, unknown>;
  }) => Promise<unknown>;
  /** Pre-selects a provider when the dialog opens -- fed by the `?create=`
   * query param read in pages/Index.tsx, the deep link node config uses
   * for its "+ New connection" action (architecture doc Section 0.5's
   * cross-app navigation contract: `shell.navigateTo("connections", {
   * query: { create: "slack" } })`). Undefined for the ordinary
   * "New Connection" button click. */
  defaultProvider?: string;
}

export default function ConnectionFormDialog({ open, definitions, onClose, onCreate, defaultProvider }: Props) {
  const [providerKey, setProviderKey] = useState<string>('');
  const [name, setName] = useState('');
  const [scope, setScope] = useState<ConnectionScope>('user');
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const definition = definitions.find((d) => d.provider === providerKey);
  // design doc §9 -- only "system" trust-level definitions are usable here;
  // "custom" is a roadmap-only trust boundary the backend doesn't resolve
  // credentials for yet.
  const selectableDefinitions = definitions.filter((d) => d.trustLevel === 'system');
  const isOAuth = definition?.authenticationType === 'oauth2';

  const schema = useMemo(
    () => (definition ? connectionSchemaToPropertiesSchema(definition.schema) : []),
    [definition],
  );

  const reset = () => {
    setProviderKey('');
    setName('');
    setScope('user');
    setValues({});
    setErrors({});
    setSubmitError(null);
  };

  // Apply the deep-linked provider once, whenever the dialog transitions
  // to open with one pending -- mirrors handleProviderChange's side
  // effects (seed values from that provider's schema) rather than just
  // setting providerKey alone, so a deep-linked provider behaves exactly
  // like the user having picked it from the dropdown.
  useEffect(() => {
    if (!open || !defaultProvider || providerKey) return;
    const match = definitions.find((d) => d.provider === defaultProvider);
    if (!match) return;
    setProviderKey(match.provider);
    setValues(initialPropertyValues(connectionSchemaToPropertiesSchema(match.schema)));
    setName(match.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultProvider, definitions]);

  const handleProviderChange = (next: string) => {
    setProviderKey(next);
    const nextDefinition = definitions.find((d) => d.provider === next);
    setValues(nextDefinition ? initialPropertyValues(connectionSchemaToPropertiesSchema(nextDefinition.schema)) : {});
    setErrors({});
    if (!name) setName(nextDefinition?.name ?? '');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async () => {
    if (!definition || isOAuth) return;
    const fieldErrors = validateProperties(schema, values);
    if (!name.trim()) fieldErrors._name = 'Name is required';
    if (Object.keys(fieldErrors).length) {
      setErrors(fieldErrors);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onCreate({ name: name.trim(), provider: definition.provider, scope, credentialData: values });
      reset();
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to create connection');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Connection</DialogTitle>
          <DialogDescription>
            Credentials are encrypted at rest and are never shown again after saving.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          <div>
            <Label className="text-xs">Provider</Label>
            <Select value={providerKey} onValueChange={handleProviderChange}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Choose a provider..." />
              </SelectTrigger>
              <SelectContent>
                {selectableDefinitions.map((d) => (
                  <SelectItem key={d.provider} value={d.provider}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {definition && isOAuth && (
            <p className="text-xs text-muted-foreground rounded-md border border-border bg-muted/40 p-2.5">
              {definition.name} connects via OAuth. That flow isn't wired up on the backend yet --
              choose a different provider for now.
            </p>
          )}

          {definition && !isOAuth && (
            <>
              <div>
                <Label className="text-xs">Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={`e.g. Production ${definition.name}`}
                  className="mt-1"
                />
                {errors._name && <p className="text-[10px] font-medium text-destructive mt-1">{errors._name}</p>}
              </div>

              <div>
                <Label className="text-xs">Scope</Label>
                <Select value={scope} onValueChange={(v) => setScope(v as ConnectionScope)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">User — only I can use this connection</SelectItem>
                    <SelectItem value="tenant">Tenant — anyone in this tenant can use it</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs mb-2 block">Credentials</Label>
                <PropertyFieldRenderer
                  schema={schema}
                  values={values}
                  errors={errors}
                  onChange={(key, value) => {
                    setValues((prev) => ({ ...prev, [key]: value }));
                    setErrors((prev) => {
                      if (!prev[key]) return prev;
                      const next = { ...prev };
                      delete next[key];
                      return next;
                    });
                  }}
                />
              </div>
            </>
          )}

          {submitError && <p className="text-xs font-medium text-destructive">{submitError}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!definition || isOAuth || submitting} className="gap-1.5">
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Create Connection
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
