import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = (name) => readFile(new URL(`./${name}`, import.meta.url), 'utf8')

test('Kubernetes workloads use the current app entry points and secret references', async () => {
  const [api, worker, migration] = await Promise.all([
    read('deployhub-api.yaml'),
    read('deployhub-worker.yaml'),
    read('deployhub-migration.yaml'),
  ])

  assert.match(api, /command:\s*\["node",\s*"backend\/index\.js"\]/)
  assert.match(api, /path:\s*\/health\/live/)
  assert.match(api, /path:\s*\/health\/ready/)
  assert.match(api, /name:\s*deployhub-api-secrets[\s\S]*key:\s*DATABASE_URL/)
  assert.match(api, /name:\s*deployhub-api-secrets[\s\S]*key:\s*JWT_SECRET/)
  assert.match(api, /type:\s*ClusterIP/)
  assert.match(worker, /command:\s*\["node",\s*"orchestration\/worker\.js"\]/)
  assert.match(worker, /schema_migrations[\s\S]*0006/)
  assert.match(migration, /command:\s*\["node",\s*"database\/migrate\.js"\]/)
  assert.match(migration, /__MIGRATION_JOB_NAME__/)
})

test('runtime configuration disables customer execution and publishing', async () => {
  const config = await read('deployhub-config.yaml')
  assert.match(config, /EXECUTION_PROVIDER:\s*"disabled"/)
  assert.match(config, /ISOLATED_EXECUTOR_ENABLED:\s*"false"/)
  assert.match(config, /SOURCE_RESOLVER:\s*"disabled"/)
  assert.match(config, /REGISTRY_PUSH_ENABLED:\s*"false"/)
  assert.match(config, /REGISTRY_PROVIDER:\s*"disabled"/)
})

test('tunnel manifest is connector-only and reads its token from a Secret', async () => {
  const tunnel = await read('deployhub-cloudflare-tunnel.yaml')
  assert.match(tunnel, /name:\s*deployhub-cloudflare-tunnel/)
  assert.match(tunnel, /secretKeyRef:[\s\S]*name:\s*deployhub-cloudflare-tunnel[\s\S]*key:\s*TUNNEL_TOKEN/)
  assert.match(tunnel, /path:\s*\/ready/)
  assert.doesNotMatch(tunnel, /hostname:|ingress:|type:\s*LoadBalancer|hostPort:/i)
  assert.doesNotMatch(tunnel, /eyJ[A-Za-z0-9_-]{20,}/)
})
