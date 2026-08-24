# rm_client_connection_builder

Connections sub-app for Ripen Mango -- manages reusable, credential-backed
Connections (Slack, HTTP APIs, Postgres, AWS, SendGrid, etc.) that workflow
nodes reference by ID rather than re-entering credentials per node.

Extracted from `rm_workflow_client` as its own app -- see
`rm_client_core/ripen_frontend_application_platform_architecture.md`,
**Section 0.5** for the extraction rationale and **Section 24b** for the
Connection-vs-Node property split and the list-endpoint contract
`rm_workflow_client` calls directly (`GET api/connections/`) without
mounting this app.

## Stack

React 18.3 / Vite 5.4, same major versions as `rm_workflow_client` and the
same web-component embedding pattern (Shadow DOM, `MemoryRouter` when
embedded) -- see that repo's `web-component-entry.tsx` for the pattern
this one mirrors.

Schema-to-form rendering (`src/lib/property-dsl.ts`,
`property-validation.ts`, `components/PropertyFieldRenderer.tsx`) is this
app's **own copy**, not shared with `rm_workflow_client` or
`rm-form-builder` -- see architecture doc Section 24a (no
`@ripen/schema-form` package; duplication is small enough to tolerate for
now, with tripwires listed there for when to revisit).

## Run

```bash
npm install
npm run dev              # standalone, http://localhost:8083
npm run build:webcomponent   # produces dist-webcomponent/rm-connection-builder.{js,css}
npm run preview:webcomponent # serves the web-component build, port 8084
```

Requires `rm_workflow_store` running on `:8000` (proxied via `/api`, see
`vite.config.ts`) for auth and connection endpoints.

## Cross-app navigation

Node config in `rm_workflow_client` deep-links here to create a new
connection: `shell.navigateTo("connections", { query: { create: "slack" }
})`. This app reads that as `?create=<provider>` in `pages/Index.tsx` and
opens the create dialog pre-selected to that provider (see
`ConnectionFormDialog`'s `defaultProvider` prop). The web-component entry
also accepts an `initial-path` attribute so the shell can seed this
directly on mount, not just via in-app URL params.
