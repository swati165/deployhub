# Kubernetes deployment bundle

This bundle targets the current repository layout. The API image is built from
`docker/Dockerfile.api`; it contains the Vite-built frontend and serves it from
the API process. The `deployhub-api` ClusterIP Service is therefore both the
same-origin frontend endpoint and the `/api` endpoint. The worker uses the same
immutable image with the `orchestration/worker.js` command.

## Required existing resources

- Namespace `deployhub` and a healthy PostgreSQL Service named
  `deployhub-postgres`.
- The existing PostgreSQL data volume and its credential Secret must be
  preserved; this bundle intentionally does not create, replace, or resize
  PostgreSQL storage.
- Secret `deployhub-api-secrets` with non-empty `DATABASE_URL` and
  `JWT_SECRET` keys. Do not commit this Secret or pass values on a command line.
- Replace `__DEPLOYHUB_IMAGE__` with the immutable SHA-256 digest for an image
  built from the current repository. Do not reuse the previous
  `deployflow-backend-main` digest.
- Replace `__CLOUDFLARED_IMAGE__` with the approved immutable cloudflared image
  digest before applying the tunnel manifest.

The manifests are templates and are not directly applicable until those image
placeholders are replaced. Validate them with a server-side dry run before an
apply. The migration Job also requires a unique `__MIGRATION_JOB_NAME__`.

## Data migration safety

The Sydney database currently has legacy migration history recorded as
`001_initial_schema.sql` through `004_build_only_status.sql`. The current
repository migrator expects the new `0001`-`0007` migration series and checks
history checksums. Do not run `deployhub-migration.yaml` against the existing
Sydney database until a reviewed data-preserving migration path is prepared and
tested against a copy. Existing PostgreSQL data and its 20Gi PVC must remain
untouched.

## Execution and publication safety

The ConfigMap keeps `EXECUTION_PROVIDER=disabled`,
`ISOLATED_EXECUTOR_ENABLED=false`, `SOURCE_RESOLVER=disabled`,
`REGISTRY_PUSH_ENABLED=false`, and `REGISTRY_PROVIDER=disabled`. Do not enable
these settings as part of application rollout. The worker can consume queued
jobs, but its configured execution and registry providers do not execute
customer code or publish images.

The Cloudflare manifest only starts outbound tunnel connectors and references
the existing `deployhub-cloudflare-tunnel/TUNNEL_TOKEN` Secret. It does not
define hostnames, routes, DNS, or Cloudflare records. The connector token must
be validated before deployment; no token value belongs in this repository.
Public hostnames and routes are separate Cloudflare-side configuration and are
intentionally out of scope here.
