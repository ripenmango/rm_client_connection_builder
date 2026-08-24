/**
 * App-level types for rm_connection (source repo
 * /Users/lsharma/personal/rm_connection_manager, installed and run as
 * part of rm_workflow_store's root Django process -- mounted at
 * "api/connections/" in rm_workflow_store/config/urls.py, same :8000
 * proxy as everything else, see vite.config.ts).
 *
 * See ripen_mango_connection_manager_design.md for the backend design this
 * mirrors (section refs below point there).
 */

// design doc §14
export type ConnectionScope = 'user' | 'tenant' | 'system';

// design doc §12
export type ConnectionStatus = 'created' | 'active' | 'expired' | 'revoked' | 'error';

// design doc §5 -- ConnectionDefinition.authentication_type
export type AuthenticationType =
  | 'none'
  | 'api_key'
  | 'basic_auth'
  | 'bearer_token'
  | 'oauth2'
  | 'oauth1'
  | 'aws_credentials'
  | 'database'
  | 'custom';

// design doc §9 -- "system" plugins run in-process and resolve() returns
// plaintext; "custom" plugins are roadmap-only (backend's
// ConnectionManager.resolve() raises NotImplementedError for them today).
// The frontend only lets people create connections for trust_level="system"
// definitions -- see ConnectionFormDialog.tsx.
export type TrustLevel = 'system' | 'custom';

// design doc §4/§6 decision item 6 -- ConnectionDefinition.schema's field
// shape, as validated server-side by
// rm_connection/services/schema_validation.py's _SUPPORTED_FIELD_TYPES.
export type ConnectionFieldType = 'string' | 'secret' | 'url' | 'boolean' | 'integer' | 'number';

export interface ConnectionSchemaField {
  name: string;
  type: ConnectionFieldType;
  required?: boolean;
  label?: string;
  helpText?: string;
  placeholder?: string;
}

export interface ConnectionSchema {
  fields: ConnectionSchemaField[];
}

/**
 * A provider's published connection definition (design doc §4). No live
 * catalog endpoint exists yet -- sourced from
 * src/data/mockConnectionDefinitions.ts via connectionDefinitionService.ts
 * for now. See that service's docstring for the swap-to-real-API path.
 */
export interface ConnectionDefinition {
  provider: string;
  name: string;
  version: string;
  connectionType: string;
  authenticationType: AuthenticationType;
  trustLevel: TrustLevel;
  schema: ConnectionSchema;
  oauthAuthorizationUrl?: string;
  oauthTokenUrl?: string;
  oauthScopes?: string[];
  isActive: boolean;
}

/**
 * A Connection resource as the management API returns it (design doc §20 --
 * metadata only, never credential material). Maps 1:1 to
 * rm_connection/api/serializers.py's ConnectionSerializer fields.
 */
export interface Connection {
  id: string;
  name: string;
  provider: string;
  connectionType: string;
  scope: ConnectionScope;
  status: ConnectionStatus;
  expiresAt: string | null;
  lastValidatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
