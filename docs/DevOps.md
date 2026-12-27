# DevOps — SunoGov
**Course:** DevOps Principles and Practices (SE, Riphah International University)
**Capstone:** End-to-End CI/CD Pipeline (Project, 10%)

This file maps each course week/tool from the course outline to what exists in this repo, so the pipeline is easy to demo and document for the final report.

---

## 1. Pipeline Architecture (Project Task 1)

```
Developer push / PR to main
        │
        ▼
GitHub Actions  (.github/workflows/ci-cd.yml)
  1. Build & Test    → npm ci, tsc --noEmit, next build
  2. Security        → npm audit, Trivy FS scan (SARIF), Gitleaks secret scan
  3. Docker          → build image, Trivy image scan, push to GHCR
  4. Deploy          → update Helm image tag → ArgoCD syncs to Kubernetes
        │
        ▼
Kubernetes (k8s/ or k8s/helm/sunogov)
  - Deployment (2 replicas, RollingUpdate, probes on /api/health)
  - Service, Ingress, HPA (2–6 pods, 70% CPU)
  - ConfigMap (non-secret env) + Secret (API keys, created from Vault in prod)
        │
        ▼
Monitoring (monitoring/)
  - Prometheus scrapes /api/metrics
  - Alert rules: 5xx rate > 5%, p95 latency > 3s (SLOs)
  - Grafana (provisioned data source)
```

---

## 2. Course Outline → Repository Map

| Week | Topic | Where it lives |
|------|-------|----------------|
| W2 | Git, branching, PR review | `.git`, PR-based workflow on `main` |
| W3 | Continuous Integration (GitHub Actions) | `.github/workflows/ci-cd.yml` → `build-test` |
| W4 | Continuous Delivery / Deployment strategies | `k8s/deployment.yaml` (RollingUpdate `maxSurge: 1`, `maxUnavailable: 0`); Blue-Green/Canary notes below |
| W5 | Build automation & artifacts | `app/package.json`, npm lockfile, GHCR image tags |
| W6 | Docker, Dockerfile, Compose | `Dockerfile` (multi-stage, non-root), `docker-compose.yml` |
| W7 | Container registry & image security | GHCR push + Trivy image scan; ECR in Terraform |
| W9 | Kubernetes basics | `k8s/namespace.yaml`, `deployment.yaml`, `service.yaml`, `ingress.yaml` |
| W10 | Scaling, rolling updates, ConfigMaps/Secrets, Helm | `k8s/hpa.yaml`, `k8s/configmap.yaml`, `k8s/helm/sunogov/`, `k8s/examples/secret.example.yaml` |
| W10 | Multi-workload cluster tour (Assignment 3) | `k8s/deployment.yaml` (app), `k8s/canary-deployment.yaml`, `k8s/prometheus-*.yaml`, `k8s/grafana-*.yaml`, `k8s/rbac.yaml`, `k8s/networkpolicy.yaml`, `k8s/resourcequota.yaml` |
| W11 | Infrastructure as Code (Terraform) | `terraform/` (ECR with scan-on-push + lifecycle, S3 artifacts bucket) |
| W12 | Configuration management (Ansible) | `ansible/` (`site.yml`, `templates/env.j2`) |
| W13 | Monitoring & Observability | `monitoring/` (Prometheus, alert rules, Grafana provisioning), `/api/health`, `/api/metrics` |
| W14 | DevSecOps | Trivy FS/image scans, Gitleaks, `npm audit`, non-root container, secrets via env/Secret, Trivy scan-on-push |
| W15 | SRE: SLIs/SLOs, GitOps | `monitoring/alerts.yml` (availability + latency SLOs), `argocd/application.yaml` |
| W16 | AI in DevOps | AI features (Groq vision, Gemini, Qwen/OpenCode) as the app's core domain |

---

## 3. Quick Commands

### Local (Docker Compose — app + Prometheus + Grafana)
```bash
docker compose --env-file app/.env.local up --build
# App:        http://localhost:3000
# Prometheus: http://localhost:9090
# Grafana:    http://localhost:3001 (admin / GRAFANA_ADMIN_PASSWORD)
```

### Kubernetes (Minikube/Kind)
```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl create secret generic sunogov-secrets -n sunogov \
  --from-literal=GROQ_API_KEY_1=... --from-literal=GROQ_API_KEY_2=... --from-literal=GROQ_API_KEY_3=... \
  --from-literal=OPENROUTER_API_KEY=...
kubectl apply -f k8s/deployment.yaml -f k8s/service.yaml -f k8s/ingress.yaml -f k8s/hpa.yaml
```

### Helm
```bash
helm upgrade --install sunogov k8s/helm/sunogov -n sunogov --create-namespace \
  --set image.repository=ghcr.io/<owner>/sunogov --set image.tag=<sha>
```

### Terraform
```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
terraform init && terraform plan && terraform apply
```

### Ansible
```bash
cd ansible
ansible-playbook site.yml -e run_app=false
```

### GitOps
```bash
kubectl apply -f argocd/application.yaml
```

---

## 4. SLOs (W15)

| SLI | Target (SLO) | Alert |
|-----|--------------|-------|
| Availability (non-5xx / total) | 99.0% over 30 days | `SunoGovHighErrorRate` (5xx ratio > 5% for 5m) |
| Latency p95 | < 3000 ms | `SunoGovHighLatencyP95` |

Error budget for 99% over 30 days = ~7.2 hours of failed requests.

---

## 5. Deployment Strategies (W4)

- **Rolling (implemented):** `RollingUpdate maxSurge 1 / maxUnavailable 0` with readiness probes.
- **Blue-Green (to demo):** deploy a second Deployment `sunogov-green`, switch the Service selector, roll back by switching back.
- **Canary (to demo):** run a second Deployment with the new image and 1 replica, route ~10% traffic with an Ingress canary annotation, then scale.

---

## 6. Notes for the Final Report / Demo

- Add screenshots of: GitHub Actions run, Trivy scan report, `kubectl get pods`, Helm release, Prometheus targets, Grafana panel.
- Record a short demo of a push → pipeline → ArgoCD sync → new pod.
- Mention limitations honestly: rate limiting and metrics are in-memory per pod (not shared); secrets in the demo come from Kubernetes Secret, with Vault noted as the production path.
