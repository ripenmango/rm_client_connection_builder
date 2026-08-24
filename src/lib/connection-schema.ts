/**
 * Adapts a ConnectionDefinition's backend JSON Schema (`{ fields: [{ name,
 * type, required }] }`, `type` one of string/secret/url/boolean/integer/
 * number -- see rm_connection/services/schema_validation.py's
 * `_SUPPORTED_FIELD_TYPES`) into this app's `PropertiesSchema`
 * (src/lib/property-dsl.ts).
 *
 * This app owns its own renderer (per architecture doc Section 24a --
 * superseded, no shared `@ripen/schema-form` package), so this adapter is
 * this app's own copy of the same idea rm_workflow_client's
 * connection-schema.ts used to implement (that file is removed from
 * rm_workflow_client now that Connections has moved here -- see Section
 * 0.5 / 24b).
 */
import type { ConnectionFieldType, ConnectionSchema, ConnectionSchemaField } from '@/types/connection';
import type { PropertiesSchema, PropertyField, PropertyFieldType } from './property-dsl';

const CONNECTION_TO_PROPERTY_TYPE: Record<ConnectionFieldType, PropertyFieldType> = {
  string: 'text',
  secret: 'text', // rendered masked via `secret: true` below
  url: 'url',
  boolean: 'checkbox',
  integer: 'number',
  number: 'number',
};

function humanizeFieldName(name: string): string {
  return name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function toPropertyField(field: ConnectionSchemaField): PropertyField {
  return {
    // Deterministic (not random) so this stays stable across re-renders
    // when called inline in a component body -- avoids remounting inputs
    // / losing focus on every keystroke.
    id: `conn_field_${field.name}`,
    key: field.name,
    type: CONNECTION_TO_PROPERTY_TYPE[field.type],
    label: field.label ?? humanizeFieldName(field.name),
    placeholder: field.placeholder,
    helpText: field.helpText,
    validation: { required: Boolean(field.required) },
    secret: field.type === 'secret',
  };
}

export function connectionSchemaToPropertiesSchema(schema: ConnectionSchema): PropertiesSchema {
  return schema.fields.map(toPropertyField);
}
