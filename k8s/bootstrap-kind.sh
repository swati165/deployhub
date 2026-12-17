#!/usr/bin/env bash
# Creates the local kind cluster, a registry the cluster can pull from, ingress-nginx, the
# restricted dh-deployer identity, and a kubeconfig for the DeployHub worker.
# Trusted dev/demo machine only. Requires docker, kind and kubectl on PATH.
set -euo pipefail
cd "$(dirname "$0")"
CLUSTER=dh
REGISTRY_NAME=kind-registry
REGISTRY_PORT=5001
KUBECONFIG_OUT="${1:-$PWD/.generated/worker-kubeconfig}"

if ! docker ps -a --format '{{.Names}}' | grep -qx "$REGISTRY_NAME"; then
  docker run -d --restart=always --name "$REGISTRY_NAME" -p "127.0.0.1:${REGISTRY_PORT}:5000" registry:2.8.3 >/dev/null
fi
kind get clusters | grep -qx "$CLUSTER" || kind create cluster --name "$CLUSTER" --config kind-cluster.yaml --wait 120s
docker network connect kind "$REGISTRY_NAME" 2>/dev/null || true
for node in $(kind get nodes --name "$CLUSTER"); do
  docker exec "$node" mkdir -p "/etc/containerd/certs.d/localhost:${REGISTRY_PORT}"
  printf '[host."http://%s:5000"]\n' "$REGISTRY_NAME" \
    | docker exec -i "$node" sh -c "cat > /etc/containerd/certs.d/localhost:${REGISTRY_PORT}/hosts.toml"
done

kubectl --context "kind-${CLUSTER}" apply -f https://kind.sigs.k8s.io/examples/ingress/deploy-ingress-nginx.yaml >/dev/null
kubectl --context "kind-${CLUSTER}" -n ingress-nginx wait --for=condition=ready pod \
  -l app.kubernetes.io/component=controller --timeout=180s
kubectl --context "kind-${CLUSTER}" apply -f deployer-rbac.yaml

# Short-lived token for the restricted service account; re-run this script to refresh it.
TOKEN="$(kubectl --context "kind-${CLUSTER}" -n dh-apps create token dh-deployer --duration=24h)"
CA="$(kubectl --context "kind-${CLUSTER}" config view --raw --minify -o jsonpath='{.clusters[0].cluster.certificate-authority-data}')"
mkdir -p "$(dirname "$KUBECONFIG_OUT")"
umask 077
cat > "$KUBECONFIG_OUT" <<KUBE
apiVersion: v1
kind: Config
clusters:
  - name: dh
    cluster:
      server: https://${CLUSTER}-control-plane:6443
      certificate-authority-data: ${CA}
users:
  - name: dh-deployer
    user:
      token: ${TOKEN}
contexts:
  - name: dh
    context: {cluster: dh, user: dh-deployer, namespace: dh-apps}
current-context: dh
KUBE
echo "worker kubeconfig written to $KUBECONFIG_OUT"
