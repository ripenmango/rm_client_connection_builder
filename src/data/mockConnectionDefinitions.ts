/**
 * Mock ConnectionDefinition catalog -- stands in for
 * rm_connection_manager's ConnectionDefinition table (design doc §4) until
 * that catalog is exposed over HTTP. Moved here verbatim from
 * rm_workflow_client as part of the Connections app extraction
 * (architecture doc Section 0.5).
 *
 * `slack` is deliberately included even though its authenticationType is
 * `oauth2` -- the OAuth authorize/callback flow isn't built on the backend
 * yet, so ConnectionFormDialog.tsx shows it in the picker but disables
 * "Connect" for oauth2 definitions rather than pretending an unbuilt flow
 * works.
 *
 * `demo` mirrors rm_connection_manager's seed_connection_definitions.py
 * exactly (provider/connectionType/schema field name+label+placeholder) --
 * it exists purely so rm_connector_demo's `demo.echo_with_connection` node
 * has a real, resolvable Connection to pick in the Flow Builder's
 * `connectionId` field. authenticationType 'none' / trustLevel 'system'
 * means it behaves like any other provider here (only 'oauth2' is
 * special-cased in ConnectionFormDialog.tsx) -- no extra UI branch needed.
 */
import type { ConnectionDefinition } from '@/types/connection';

export const mockConnectionDefinitions: ConnectionDefinition[] = [
  {
    provider: 'http',
    name: 'HTTP API',
    version: '1.0',
    connectionType: 'http',
    authenticationType: 'api_key',
    trustLevel: 'system',
    isActive: true,
    schema: {
      fields: [
        { name: 'base_url', type: 'url', required: true, label: 'Base URL', placeholder: 'https://api.example.com' },
        { name: 'api_key', type: 'secret', required: true, label: 'API Key' },
      ],
    },
  },
  {
    provider: 'postgres',
    name: 'PostgreSQL',
    version: '1.0',
    connectionType: 'database',
    authenticationType: 'database',
    trustLevel: 'system',
    isActive: true,
    schema: {
      fields: [
        { name: 'host', type: 'string', required: true, label: 'Host' },
        { name: 'port', type: 'integer', required: true, label: 'Port' },
        { name: 'database', type: 'string', required: true, label: 'Database' },
        { name: 'username', type: 'string', required: true, label: 'Username' },
        { name: 'password', type: 'secret', required: true, label: 'Password' },
        { name: 'ssl_enabled', type: 'boolean', required: false, label: 'Require SSL' },
      ],
    },
  },
  {
    provider: 'sendgrid',
    name: 'SendGrid',
    version: '1.0',
    connectionType: 'email',
    authenticationType: 'api_key',
    trustLevel: 'system',
    isActive: true,
    schema: {
      fields: [
        { name: 'api_key', type: 'secret', required: true, label: 'API Key' },
        { name: 'sender_email', type: 'string', required: true, label: 'Default Sender Email' },
      ],
    },
  },
  {
    provider: 'aws',
    name: 'AWS',
    version: '1.0',
    connectionType: 'aws',
    authenticationType: 'aws_credentials',
    trustLevel: 'system',
    isActive: true,
    schema: {
      fields: [
        { name: 'access_key_id', type: 'string', required: true, label: 'Access Key ID' },
        { name: 'secret_access_key', type: 'secret', required: true, label: 'Secret Access Key' },
        { name: 'region', type: 'string', required: true, label: 'Region', placeholder: 'us-east-1' },
      ],
    },
  },
  {
    provider: 'slack',
    name: 'Slack',
    version: '1.0',
    connectionType: 'slack',
    authenticationType: 'oauth2',
    trustLevel: 'system',
    isActive: true,
    oauthAuthorizationUrl: 'https://slack.com/oauth/v2/authorize',
    oauthTokenUrl: 'https://slack.com/api/oauth.v2.access',
    oauthScopes: ['chat:write', 'channels:read'],
    schema: {
      fields: [
        { name: 'client_id', type: 'string', required: true, label: 'Client ID' },
        { name: 'client_secret', type: 'secret', required: true, label: 'Client Secret' },
      ],
    },
  },
  {
    provider: 'demo',
    name: 'RipenMango Demo Connector',
    version: '1.0',
    connectionType: 'demo',
    authenticationType: 'none',
    trustLevel: 'system',
    isActive: true,
    schema: {
      fields: [
        { name: 'note', type: 'string', required: false, label: 'Note', placeholder: 'Optional label for this demo connection' },
      ],
    },
  },
];
