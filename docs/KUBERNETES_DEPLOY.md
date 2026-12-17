# Kubernetes deployment (Phase 4E, opt-in)

After a job builds an image and publishes it to the registry, DeployHub can deploy that image to a
Kubernetes cluster and generate a live URL. **This is disabled by default.** It is meant for a trusted
dev/demo machine running a local [kind](https://kind.sigs.k8s.io) cluster behind a tunnel.

## What it does

`orchestration/executors/KubernetesDeployer.js` runs `kubectl` (no other tool) to apply, in order:
Deployment (image pinned by **digest**), Service, Ingress, then waits for the rollout. The deployment
moves through `APPLYING_KUBERNETES_DEPLOYMENT`, `CREATING_SERVICE`, `CREATING_INGRESS`,
`VERIFYING_ROLLOUT`, `GENERATING_LIVE_URL` and finally `RUNNING` with `live_url` set. Any failure
fails the deployment with a safe message and removes the app's resources (by label).

The live URL is `https://app-<12 hex of deployment id>.<KUBERNETES_APP_DOMAIN>`.

Manifests are built as JSON from validated values (digest, registry host, repository, UUID); nothing
from the customer repository reaches them. Pods run non-root with a read-only root filesystem, all
capabilities dropped, `RuntimeDefault` seccomp, no service-account token and CPU/memory limits. The
`dh-apps` namespace enforces the Pod Security `restricted` profile.

## Configuration (worker environment)

| Variable | Default | Meaning |
| --- | --- | --- |
| `KUBERNETES_DEPLOY_ENABLED` | `false` | Must be `true` to deploy. |
| `KUBERNETES_APP_DOMAIN` | – | Base domain for generated hostnames (required when enabled). |
| `KUBERNETES_APP_SCHEME` | `https` | Scheme of the live URL. |
| `KUBERNETES_NAMESPACE` | `dh-apps` | Namespace the deployer writes to. |
| `KUBERNETES_PULL_REGISTRY` | pushed registry | Registry host as seen by the cluster (differs from the push host for kind). |

## Local kind setup (trusted machine only)

1. Install `docker`, `kind`, `kubectl`.
2. `k8s/bootstrap-kind.sh` creates the cluster, a registry the cluster can pull from
   (`localhost:5001`), ingress-nginx, the restricted `dh-deployer` service account
   (`k8s/deployer-rbac.yaml`: Deployments/Services/Ingresses in `dh-apps` only) and a kubeconfig at
   `k8s/.generated/worker-kubeconfig` (24 h token; re-run to refresh). The file is git-ignored.
3. Start the worker with `docker/compose.worker-kubernetes.yaml` (adds `kubectl`, the kubeconfig, the
   `kind` network and a small forwarder so `127.0.0.1:5001` inside the worker reaches the registry).
4. Set `REGISTRY_HOST=127.0.0.1:5001`, `KUBERNETES_PULL_REGISTRY=localhost:5001`,
   `KUBERNETES_DEPLOY_ENABLED=true`, `KUBERNETES_APP_DOMAIN=<your domain>`.
5. Route `*.<your domain>` through a tunnel to `http://localhost:8080` (the ingress).

## Known limitations

- kind's default CNI does not enforce NetworkPolicy, so app pods are not network-isolated from each other.
- Apps run on subdomains of the same registrable domain as the DeployHub site; use a separate domain
  before exposing this to untrusted users.
- Only dependency-free static Node projects are built (see `ISOLATED_RUNTIME_IMAGE.md`).
- Single node, single replica, no autoscaling, no cleanup of old deployments yet.
- The local registry is unauthenticated and does not enforce tag immutability.
