/**
 * "Rotate Credential" dialog for an existing Connection. Moved here
 * verbatim from rm_workflow_client as part of the Connections app
 * extraction (architecture doc Section 0.5), with the renderer import path
 * updated. Fields always start blank: the current credential value is
 * never fetched back for editing (design doc §20 -- no endpoint ever
 * returns decrypted credential material), so this is always "enter a
 * replacement", never "edit the existing one".
 */
import { useEffect, useMemo, useState } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import PropertyFieldRenderer from '@/components/PropertyFieldRenderer';
import { validateProperties, initialPropertyValues } from '@/lib/property-validation';
import { connectionSchemaToPropertiesSchema } from '@/lib/connection-schema';
import { Connection, ConnectionDefinition } from '@/types/connection';

interface Props {
  connection: Connection | null;
  definitions: ConnectionDefinition[];
  onClose: () => void;
  onRotate: (id: string, credentialData: Record<string, unknown>) => Promise<unknown>;
}

export default function RotateCredentialDialog({ connection, definitions, onClose, onRotate }: Props) {
  const definition = definitions.find((d) => d.provider === connection?.provider);
  const schema = useMemo(
    () => (definition ? connectionSchemaToPropertiesSchema(definition.schema) : []),
    [definition],
  );
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // This dialog stays mounted across opens (parent toggles `connection`
  // rather than unmounting) -- reset the form whenever a different
  // connection is targeted, rather than only on first mount.
  useEffect(() => {
    setValues(schema.length ? initialPropertyValues(schema) : {});
    setErrors({});
    setSubmitError(null);
  }, [connection?.id, schema]);

  const handleClose = () => {
    setValues({});
    setErrors({});
    setSubmitError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!connection || !definition) return;
    const fieldErrors = validateProperties(schema, values);
    if (Object.keys(fieldErrors).length) {
      setErrors(fieldErrors);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onRotate(connection.id, values);
      handleClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to rotate credential');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={!!connection} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rotate Credential — {connection?.name}</DialogTitle>
          <DialogDescription>
            Enter the new credential values. The previous credential is replaced immediately once saved.
          </DialogDescription>
        </DialogHeader>

        {definition ? (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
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
            {submitError && <p className="text-xs font-medium text-destructive">{submitError}</p>}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            No known provider definition for this connection — can't render credential fields.
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!definition || submitting} className="gap-1.5">
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save New Credential
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
