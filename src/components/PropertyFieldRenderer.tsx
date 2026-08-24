/**
 * Renders a Connection definition's schema (adapted via connection-schema.ts)
 * as real inputs. Trimmed copy of rm_workflow_client's
 * PropertyFieldRenderer.tsx -- only the field types this app's DSL supports
 * (text/number/url/checkbox, see lib/property-dsl.ts) have cases here; no
 * select/textarea/keyValue since no ConnectionFieldType maps to them.
 */
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import type { PropertiesSchema, PropertyField, PropertyValues } from '@/lib/property-dsl';
import { isVisible } from '@/lib/property-validation';

interface FieldProps {
  field: PropertyField;
  value: unknown;
  error?: string;
  onChange: (v: unknown) => void;
}

function PropertyFieldControl({ field, value, error, onChange }: FieldProps) {
  const invalid = Boolean(error);
  const describedBy = invalid ? `${field.id}-error` : undefined;

  const control = (() => {
    switch (field.type) {
      case 'checkbox':
        return (
          <div className="flex items-center gap-2">
            <Checkbox
              id={field.id}
              checked={Boolean(value)}
              onCheckedChange={(c) => onChange(Boolean(c))}
            />
            <Label htmlFor={field.id} className="font-normal text-xs">
              {field.placeholder || field.label}
            </Label>
          </div>
        );
      case 'number':
        return (
          <Input
            id={field.id}
            type="number"
            value={String(value ?? '')}
            placeholder={field.placeholder}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            min={field.validation?.min}
            max={field.validation?.max}
            onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
          />
        );
      default: {
        // text and url fall back to a plain input
        const inputType = field.type === 'url' ? 'url' : 'text';
        return (
          <Input
            id={field.id}
            type={field.secret ? 'password' : inputType}
            value={String(value ?? '')}
            placeholder={field.placeholder}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            onChange={(e) => onChange(e.target.value)}
          />
        );
      }
    }
  })();

  if (field.type === 'checkbox') {
    return (
      <div className="grid gap-1">
        {control}
        {field.helpText && <p className="text-[10px] text-muted-foreground">{field.helpText}</p>}
        {error && <p id={`${field.id}-error`} className="text-[10px] font-medium text-destructive">{error}</p>}
      </div>
    );
  }

  return (
    <div className="grid gap-1">
      <Label htmlFor={field.id} className="text-xs">
        {field.label}
        {field.validation?.required && <span className="ml-1 text-destructive">*</span>}
      </Label>
      {control}
      {field.helpText && <p className="text-[10px] text-muted-foreground">{field.helpText}</p>}
      {error && <p id={`${field.id}-error`} className="text-[10px] font-medium text-destructive">{error}</p>}
    </div>
  );
}

interface Props {
  schema: PropertiesSchema;
  values: PropertyValues;
  errors?: Record<string, string>;
  onChange: (key: string, value: unknown) => void;
}

export default function PropertyFieldRenderer({ schema, values, errors, onChange }: Props) {
  const fields = schema.filter((f) => isVisible(f.visibleWhen, values));

  if (fields.length === 0) {
    return <p className="text-xs text-muted-foreground">This provider has no configurable credential fields.</p>;
  }

  return (
    <div className="space-y-3">
      {fields.map((field) => (
        <PropertyFieldControl
          key={field.id}
          field={field}
          value={values[field.key]}
          error={errors?.[field.key]}
          onChange={(v) => onChange(field.key, v)}
        />
      ))}
    </div>
  );
}
