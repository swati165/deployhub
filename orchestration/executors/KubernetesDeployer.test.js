import test from 'node:test'
import assert from 'node:assert/strict'
import { KubernetesDeployer, KubernetesDeployError, createConfiguredKubernetesDeployer } from './KubernetesDeployer.js'

const deploymentId = '1a2b3c4d-1111-4222-8333-444455556666'
const digest = `sha256:${'c'.repeat(64)}`

function createDeployer({ failOn = null, pullRegistry = null } = {}) {
  const calls = []
  const deployer = new KubernetesDeployer({
    domain: 'apps.example.test',
    pullRegistry,
    run: async (command, args, options) => {
      calls.push({ command, args, options })
      const verb = args.find((arg) => ['apply', 'rollout', 'delete'].includes(arg))
      return { code: failOn === verb ? 1 : 0, stdout: '', stderr: 'boom', outputBytes: 0 }
    },
  })
  return { deployer, calls }
}

const request = { deploymentId, registry: '127.0.0.1:5051', repository: 'deployhub/app', digest }

test('builds a hardened Deployment, Service and Ingress pinned to the image digest', () => {
  const { deployer } = createDeployer({ pullRegistry: 'localhost:5001' })
  const manifests = deployer.buildManifests(request)
  assert.equal(manifests.name, 'app-1a2b3c4d1111')
  assert.equal(manifests.host, 'app-1a2b3c4d1111.apps.example.test')
  const container = manifests.deployment.spec.template.spec.containers[0]
  assert.equal(container.image, `localhost:5001/deployhub/app@${digest}`)
  assert.equal(container.securityContext.readOnlyRootFilesystem, true)
  assert.equal(container.securityContext.runAsNonRoot, true)
  assert.deepEqual(container.securityContext.capabilities.drop, ['ALL'])
  assert.equal(manifests.deployment.spec.template.spec.automountServiceAccountToken, false)
  assert.equal(manifests.deployment.spec.template.spec.securityContext.seccompProfile.type, 'RuntimeDefault')
  assert.equal(manifests.ingress.spec.rules[0].host, manifests.host)
})

test('uses the pushed registry host when no pull registry override is set', () => {
  const { deployer } = createDeployer()
  assert.equal(
    deployer.buildManifests(request).deployment.spec.template.spec.containers[0].image,
    `127.0.0.1:5051/deployhub/app@${digest}`,
  )
})

test('rejects anything that is not an immutable digest or a valid repository', () => {
  const { deployer } = createDeployer()
  for (const bad of [
    { digest: 'latest' },
    { digest: `sha256:${'z'.repeat(64)}` },
    { repository: 'Evil/../Repo' },
    { repository: 'app\n- name: x' },
    { registry: 'host with spaces' },
    { deploymentId: 'not-a-uuid' },
  ]) {
    assert.throws(() => deployer.buildManifests({ ...request, ...bad }), KubernetesDeployError)
  }
})

test('deploy applies, verifies the rollout and returns the live URL, reporting each stage in order', async () => {
  const { deployer, calls } = createDeployer()
  const stages = []
  const result = await deployer.deploy(request, { onStage: async (stage) => stages.push(stage) })
  assert.equal(result.liveUrl, 'https://app-1a2b3c4d1111.apps.example.test')
  assert.deepEqual(stages, [
    'APPLYING_KUBERNETES_DEPLOYMENT', 'CREATING_SERVICE', 'CREATING_INGRESS', 'VERIFYING_ROLLOUT', 'GENERATING_LIVE_URL',
  ])
  assert.equal(calls.filter(({ args }) => args.includes('apply')).length, 3)
  assert.ok(calls.some(({ args }) => args.includes('rollout') && args.includes('status')))
  assert.ok(calls.every(({ command }) => command === 'kubectl'))
  assert.ok(calls.every(({ args }) => args.includes('--namespace') && args.includes('dh-apps')))
  assert.doesNotThrow(() => JSON.parse(calls[0].options.input))
})

test('a failed rollout cleans up by label and reports a safe error without kubectl output', async () => {
  const { deployer, calls } = createDeployer({ failOn: 'rollout' })
  await assert.rejects(deployer.deploy(request), (error) => {
    assert.equal(error.code, 'KUBERNETES_ROLLOUT_FAILED')
    assert.doesNotMatch(error.message, /boom/)
    return true
  })
  const cleanup = calls.find(({ args }) => args.includes('delete'))
  assert.ok(cleanup)
  assert.ok(cleanup.args.includes(`deployhub.io/deployment-id=${deploymentId}`))
})

test('the deployer is disabled unless explicitly enabled and validates its configuration', () => {
  assert.equal(createConfiguredKubernetesDeployer({}), null)
  assert.equal(createConfiguredKubernetesDeployer({ KUBERNETES_DEPLOY_ENABLED: 'false' }), null)
  assert.throws(() => createConfiguredKubernetesDeployer({ KUBERNETES_DEPLOY_ENABLED: 'true' }), KubernetesDeployError)
  const deployer = createConfiguredKubernetesDeployer({
    KUBERNETES_DEPLOY_ENABLED: 'true',
    KUBERNETES_APP_DOMAIN: 'deploy-hub.shop',
  })
  assert.equal(deployer.liveUrl(deploymentId), 'https://app-1a2b3c4d1111.deploy-hub.shop')
})
