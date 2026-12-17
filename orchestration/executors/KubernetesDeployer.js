import { runBoundedCommand } from './boundedCommand.js'

const DIGEST_PATTERN = /^sha256:[a-f0-9]{64}$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const REGISTRY_HOST_PATTERN = /^[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?(?::[0-9]{1,5})?$/
const REPOSITORY_PATTERN = /^[a-z0-9]+(?:[._-][a-z0-9]+)*(?:\/[a-z0-9]+(?:[._-][a-z0-9]+)*)*$/
const DOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/
const NAMESPACE_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
const APP_PORT = 3000
const MAX_KUBECTL_OUTPUT_BYTES = 64 * 1024

export class KubernetesDeployError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'KubernetesDeployError'
    this.code = code
  }
}

/**
 * Deploys an already-published application image to Kubernetes by immutable digest and
 * exposes it on a generated hostname. The only tool used is `kubectl`; manifests are built
 * as JSON objects from validated values, never from repository-controlled text.
 */
export class KubernetesDeployer {
  #domain
  #namespace
  #pullRegistry
  #kubectl
  #run
  #rolloutTimeoutMs
  #scheme

  constructor({
    domain,
    namespace = 'dh-apps',
    pullRegistry = null,
    kubectl = 'kubectl',
    run = runBoundedCommand,
    rolloutTimeoutMs = 120_000,
    scheme = 'https',
  } = {}) {
    if (typeof domain !== 'string' || !DOMAIN_PATTERN.test(domain)) {
      throw new KubernetesDeployError('KUBERNETES_CONFIGURATION_INVALID', 'Kubernetes application domain is invalid.')
    }
    if (typeof namespace !== 'string' || !NAMESPACE_PATTERN.test(namespace)) {
      throw new KubernetesDeployError('KUBERNETES_CONFIGURATION_INVALID', 'Kubernetes namespace is invalid.')
    }
    if (pullRegistry !== null && (typeof pullRegistry !== 'string' || !REGISTRY_HOST_PATTERN.test(pullRegistry))) {
      throw new KubernetesDeployError('KUBERNETES_CONFIGURATION_INVALID', 'Kubernetes pull registry is invalid.')
    }
    if (typeof kubectl !== 'string' || !kubectl || typeof run !== 'function'
      || !Number.isSafeInteger(rolloutTimeoutMs) || rolloutTimeoutMs < 1000 || rolloutTimeoutMs > 600_000
      || (scheme !== 'https' && scheme !== 'http')) {
      throw new KubernetesDeployError('KUBERNETES_CONFIGURATION_INVALID', 'Kubernetes deployer configuration is invalid.')
    }
    this.#domain = domain
    this.#namespace = namespace
    this.#pullRegistry = pullRegistry
    this.#kubectl = kubectl
    this.#run = run
    this.#rolloutTimeoutMs = rolloutTimeoutMs
    this.#scheme = scheme
  }

  get name() {
    return 'kubernetes-kubectl'
  }

  resourceName(deploymentId) {
    if (typeof deploymentId !== 'string' || !UUID_PATTERN.test(deploymentId)) {
      throw new KubernetesDeployError('KUBERNETES_REQUEST_INVALID', 'Deployment identity is invalid.')
    }
    return `app-${deploymentId.replace(/-/g, '').toLowerCase().slice(0, 12)}`
  }

  liveUrl(deploymentId) {
    return `${this.#scheme}://${this.resourceName(deploymentId)}.${this.#domain}`
  }

  buildManifests({ deploymentId, registry, repository, digest }) {
    const name = this.resourceName(deploymentId)
    const host = `${name}.${this.#domain}`
    const pullHost = this.#pullRegistry ?? registry
    if (typeof pullHost !== 'string' || !REGISTRY_HOST_PATTERN.test(pullHost)
      || typeof repository !== 'string' || !REPOSITORY_PATTERN.test(repository)
      || typeof digest !== 'string' || !DIGEST_PATTERN.test(digest)) {
      throw new KubernetesDeployError('KUBERNETES_REQUEST_INVALID', 'Published image reference is invalid.')
    }
    const labels = { app: name, 'app.kubernetes.io/managed-by': 'deployhub', 'deployhub.io/deployment-id': deploymentId.toLowerCase() }
    const metadata = { name, namespace: this.#namespace, labels }
    return {
      name,
      host,
      deployment: {
        apiVersion: 'apps/v1',
        kind: 'Deployment',
        metadata,
        spec: {
          replicas: 1,
          selector: { matchLabels: { app: name } },
          template: {
            metadata: { labels },
            spec: {
              automountServiceAccountToken: false,
              enableServiceLinks: false,
              securityContext: { seccompProfile: { type: 'RuntimeDefault' } },
              containers: [{
                name: 'app',
                image: `${pullHost}/${repository}@${digest}`,
                imagePullPolicy: 'IfNotPresent',
                ports: [{ containerPort: APP_PORT }],
                readinessProbe: { httpGet: { path: '/', port: APP_PORT }, periodSeconds: 2 },
                resources: {
                  requests: { cpu: '20m', memory: '32Mi' },
                  limits: { cpu: '250m', memory: '128Mi' },
                },
                securityContext: {
                  allowPrivilegeEscalation: false,
                  readOnlyRootFilesystem: true,
                  runAsNonRoot: true,
                  capabilities: { drop: ['ALL'] },
                },
              }],
            },
          },
        },
      },
      service: {
        apiVersion: 'v1',
        kind: 'Service',
        metadata,
        spec: { selector: { app: name }, ports: [{ port: 80, targetPort: APP_PORT }] },
      },
      ingress: {
        apiVersion: 'networking.k8s.io/v1',
        kind: 'Ingress',
        metadata,
        spec: {
          ingressClassName: 'nginx',
          rules: [{
            host,
            http: { paths: [{ path: '/', pathType: 'Prefix', backend: { service: { name, port: { number: 80 } } } }] },
          }],
        },
      },
    }
  }

  /**
   * @param request {deploymentId, registry, repository, digest}
   * @param options {onStage(stage, message), signal}
   * @returns {{liveUrl: string, host: string, name: string}}
   */
  async deploy(request, { onStage = async () => {}, signal } = {}) {
    const manifests = this.buildManifests(request)
    try {
      await onStage('APPLYING_KUBERNETES_DEPLOYMENT', 'Applying the Kubernetes Deployment by immutable image digest.')
      await this.#apply(manifests.deployment, signal)
      await onStage('CREATING_SERVICE', 'Creating the Kubernetes Service.')
      await this.#apply(manifests.service, signal)
      await onStage('CREATING_INGRESS', 'Creating the Kubernetes Ingress for the generated hostname.')
      await this.#apply(manifests.ingress, signal)
      await onStage('VERIFYING_ROLLOUT', 'Waiting for the Kubernetes rollout to become ready.')
      await this.#kubectlRun([
        'rollout', 'status', `deployment/${manifests.name}`, `--timeout=${Math.ceil(this.#rolloutTimeoutMs / 1000)}s`,
      ], { timeoutMs: this.#rolloutTimeoutMs + 10_000, signal }, 'KUBERNETES_ROLLOUT_FAILED', 'Kubernetes rollout did not become ready.')
      await onStage('GENERATING_LIVE_URL', 'Generating the live URL.')
      return { liveUrl: this.liveUrl(request.deploymentId), host: manifests.host, name: manifests.name }
    } catch (error) {
      await this.#removeQuietly(request.deploymentId)
      if (error instanceof KubernetesDeployError) throw error
      throw new KubernetesDeployError('KUBERNETES_DEPLOY_FAILED', 'Kubernetes deployment failed.')
    }
  }

  async remove(deploymentId) {
    await this.#kubectlRun([
      'delete', 'deployment,service,ingress', '--ignore-not-found',
      '--selector', `deployhub.io/deployment-id=${deploymentId.toLowerCase()}`,
    ], { timeoutMs: 30_000 }, 'KUBERNETES_CLEANUP_FAILED', 'Kubernetes cleanup failed.')
  }

  async #removeQuietly(deploymentId) {
    try {
      await this.remove(deploymentId)
    } catch {
      // Best effort: the original failure is what gets reported.
    }
  }

  async #apply(manifest, signal) {
    await this.#kubectlRun(['apply', '-f', '-'], {
      timeoutMs: 30_000,
      signal,
      input: JSON.stringify(manifest),
    }, 'KUBERNETES_APPLY_FAILED', 'Kubernetes rejected the application manifest.')
  }

  async #kubectlRun(args, { timeoutMs, signal, input }, code, message) {
    const result = await this.#run(this.#kubectl, [
      '--namespace', this.#namespace, '--request-timeout=25s', ...args,
    ], { timeoutMs, maxOutputBytes: MAX_KUBECTL_OUTPUT_BYTES, signal, input })
    if (result.code !== 0) throw new KubernetesDeployError(code, message)
    return result
  }
}

export function createConfiguredKubernetesDeployer(env = process.env) {
  if (env.KUBERNETES_DEPLOY_ENABLED !== 'true') return null
  return new KubernetesDeployer({
    domain: env.KUBERNETES_APP_DOMAIN,
    namespace: env.KUBERNETES_NAMESPACE || 'dh-apps',
    pullRegistry: env.KUBERNETES_PULL_REGISTRY || null,
    scheme: env.KUBERNETES_APP_SCHEME || 'https',
  })
}
