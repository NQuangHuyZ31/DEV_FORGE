import { dump as dumpYaml } from 'js-yaml'
import type { CiPipelineConfig, CiStack, K8sConfig } from '../types/infra'

export function generateKubernetesYaml(cfg: K8sConfig): string {
  const name = cfg.appName.trim() || 'devforge-app'
  const ns = cfg.namespace.trim() || 'default'
  const healthPath = cfg.healthPath?.trim() || '/health'
  const docs: unknown[] = []

  if (cfg.includeConfigMap) {
    const data: Record<string, string> = {}
    for (const line of (cfg.envConfig || 'APP_ENV=production\nLOG_LEVEL=info').split('\n')) {
      const idx = line.indexOf('=')
      if (idx > 0) data[line.slice(0, idx).trim()] = line.slice(idx + 1).trim()
    }
    docs.push({ apiVersion: 'v1', kind: 'ConfigMap', metadata: { name: `${name}-config`, namespace: ns }, data })
  }

  const container: Record<string, unknown> = {
    name,
    image: cfg.image.trim() || 'nginx:1.27-alpine',
    ports: [{ containerPort: cfg.port }],
    ...(cfg.includeConfigMap ? { envFrom: [{ configMapRef: { name: `${name}-config` } }] } : {}),
    ...(cfg.includeResources ? { resources: { requests: { cpu: '100m', memory: '128Mi' }, limits: { cpu: cfg.cpuLimit || '500m', memory: cfg.memoryLimit || '512Mi' } } } : {}),
    ...(cfg.includeProbes ? {
      livenessProbe: { httpGet: { path: healthPath, port: cfg.port }, initialDelaySeconds: 15, periodSeconds: 20 },
      readinessProbe: { httpGet: { path: healthPath, port: cfg.port }, initialDelaySeconds: 5, periodSeconds: 10 },
    } : {}),
  }

  docs.push({
    apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name, namespace: ns, labels: { app: name } },
    spec: { replicas: cfg.replicas, selector: { matchLabels: { app: name } }, template: { metadata: { labels: { app: name } }, spec: { containers: [container] } } },
  })

  docs.push({
    apiVersion: 'v1', kind: 'Service', metadata: { name: `${name}-svc`, namespace: ns },
    spec: { selector: { app: name }, ports: [{ protocol: 'TCP', port: 80, targetPort: cfg.port }], type: cfg.serviceType || 'ClusterIP' },
  })

  if (cfg.includeHpa) {
    docs.push({
      apiVersion: 'autoscaling/v2', kind: 'HorizontalPodAutoscaler', metadata: { name: `${name}-hpa`, namespace: ns },
      spec: {
        scaleTargetRef: { apiVersion: 'apps/v1', kind: 'Deployment', name },
        minReplicas: cfg.hpaMin ?? 2, maxReplicas: cfg.hpaMax ?? 10,
        metrics: [{ type: 'Resource', resource: { name: 'cpu', target: { type: 'Utilization', averageUtilization: cfg.hpaCpuTarget ?? 75 } } }],
      },
    })
  }

  if (cfg.includeIngress) {
    const host = cfg.host.trim() || 'app.example.com'
    docs.push({
      apiVersion: 'networking.k8s.io/v1', kind: 'Ingress',
      metadata: { name: `${name}-ingress`, namespace: ns, ...(cfg.enableTls ? { annotations: { 'cert-manager.io/cluster-issuer': 'letsencrypt-prod' } } : {}) },
      spec: {
        ...(cfg.enableTls ? { tls: [{ hosts: [host], secretName: cfg.tlsSecretName?.trim() || `${name}-tls` }] } : {}),
        rules: [{ host, http: { paths: [{ path: '/', pathType: 'Prefix', backend: { service: { name: `${name}-svc`, port: { number: 80 } } } }] } }],
      },
    })
  }
  return docs.map((d) => dumpYaml(d, { noRefs: true })).join('---\n')
}

function normalizeCi(input: CiStack | CiPipelineConfig): Required<CiPipelineConfig> {
  if (typeof input === 'string') return { stack: input, branch: 'main', registry: 'ghcr', runLint: true, runTests: true, deployTarget: 'none', nodeManager: 'npm' }
  return { stack: input.stack, branch: input.branch?.trim() || 'main', registry: input.registry ?? 'ghcr', runLint: input.runLint ?? true, runTests: input.runTests ?? true, deployTarget: input.deployTarget ?? 'none', nodeManager: input.nodeManager ?? 'npm' }
}

export function generateGithubActionsYaml(input: CiStack | CiPipelineConfig): string {
  const c = normalizeCi(input)
  const pm = c.nodeManager
  const stepsByStack: Record<CiStack, string[]> = {
    node: [`      - uses: actions/setup-node@v4\n        with:\n          node-version: 22\n          cache: ${pm}`, `      - run: ${pm === 'npm' ? 'npm ci' : `${pm} install --frozen-lockfile`}`, ...(c.runLint ? [`      - run: ${pm} run lint`] : []), `      - run: ${pm} run build`, ...(c.runTests ? [`      - run: ${pm === 'npm' ? 'npm test' : `${pm} test`}`] : [])],
    laravel: [`      - uses: shivammathur/setup-php@v2\n        with:\n          php-version: '8.3'`, '      - run: composer install --no-interaction --prefer-dist', ...(c.runTests ? ['      - run: php artisan test'] : [])],
    python: [`      - uses: actions/setup-python@v5\n        with:\n          python-version: '3.12'`, '      - run: pip install -r requirements.txt', ...(c.runTests ? ['      - run: pytest'] : [])],
    go: [`      - uses: actions/setup-go@v5\n        with:\n          go-version: '1.23'`, ...(c.runTests ? ['      - run: go test ./...'] : []), '      - run: go build ./...'],
    docker: [`      - uses: docker/login-action@v3\n        with:\n          registry: ${c.registry === 'ghcr' ? 'ghcr.io' : 'docker.io'}\n          username: \${{ ${c.registry === 'ghcr' ? 'github.actor' : 'secrets.DOCKER_USER'} }}\n          password: \${{ ${c.registry === 'ghcr' ? 'secrets.GITHUB_TOKEN' : 'secrets.DOCKER_TOKEN'} }}`, `      - uses: docker/build-push-action@v6\n        with:\n          push: true\n          tags: ${c.registry === 'ghcr' ? 'ghcr.io/${{ github.repository }}:latest' : '${{ secrets.DOCKER_USER }}/app:latest'}`],
  }
  const deploy = c.deployTarget === 'ssh' ? ['      - name: Deploy via SSH\n        run: ssh ${{ secrets.SSH_USER }}@${{ secrets.SSH_HOST }} "cd /var/www/app && git pull && docker compose up -d --build"'] : c.deployTarget === 'webhook' ? ['      - name: Trigger Deploy Webhook\n        run: curl -fsS -X POST "${{ secrets.DEPLOY_WEBHOOK_URL }}"'] : []
  return [`name: CI`, `on:`, `  push:`, `    branches: [${c.branch}]`, `  pull_request:`, `    branches: [${c.branch}]`, `jobs:`, `  pipeline:`, `    runs-on: ubuntu-latest`, `    steps:`, `      - uses: actions/checkout@v4`, ...stepsByStack[c.stack], ...deploy].join('\n')
}

export function generateGitlabCiYaml(input: CiStack | CiPipelineConfig): string {
  const c = normalizeCi(input)
  if (c.stack === 'node') return `image: node:22-alpine\nstages:\n  - test\n  - build\n\ntest:\n  stage: test\n  only: [${c.branch}]\n  script:\n    - ${c.nodeManager} install\n${c.runLint ? `    - ${c.nodeManager} run lint\n` : ''}${c.runTests ? `    - ${c.nodeManager} test\n` : ''}\nbuild:\n  stage: build\n  script:\n    - ${c.nodeManager} run build`
  if (c.stack === 'laravel') return `image: php:8.3-cli\nstages:\n  - test\n\nphpunit:\n  stage: test\n  only: [${c.branch}]\n  script:\n    - composer install --no-interaction\n    - php artisan test`
  if (c.stack === 'python') return `image: python:3.12-slim\nstages:\n  - test\n\npytest:\n  stage: test\n  only: [${c.branch}]\n  script:\n    - pip install -r requirements.txt\n    - pytest`
  if (c.stack === 'go') return `image: golang:1.23-alpine\nstages:\n  - test\n  - build\n\ntest:\n  stage: test\n  script:\n    - go test ./...\n    - go build ./...`
  return `image: docker:27\nservices:\n  - docker:27-dind\nstages:\n  - package\n\nbuild_image:\n  stage: package\n  only: [${c.branch}]\n  script:\n    - docker build -t $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA .\n    - docker push $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA`
}
