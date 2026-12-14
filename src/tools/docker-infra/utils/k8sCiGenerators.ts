import { dump as dumpYaml } from 'js-yaml'
import type { CiStack, K8sConfig } from '../types/infra'

export function generateKubernetesYaml(cfg: K8sConfig): string {
  const name = cfg.appName.trim() || 'devforge-app'
  const ns = cfg.namespace.trim() || 'default'

  const deployment = {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: { name, namespace: ns, labels: { app: name } },
    spec: {
      replicas: cfg.replicas,
      selector: { matchLabels: { app: name } },
      template: {
        metadata: { labels: { app: name } },
        spec: {
          containers: [
            {
              name,
              image: cfg.image.trim() || 'nginx:1.27-alpine',
              ports: [{ containerPort: cfg.port }],
            },
          ],
        },
      },
    },
  }

  const service = {
    apiVersion: 'v1',
    kind: 'Service',
    metadata: { name: `${name}-svc`, namespace: ns },
    spec: {
      selector: { app: name },
      ports: [{ protocol: 'TCP', port: 80, targetPort: cfg.port }],
      type: 'ClusterIP',
    },
  }

  const docs: unknown[] = [deployment, service]
  if (cfg.includeIngress) {
    docs.push({
      apiVersion: 'networking.k8s.io/v1',
      kind: 'Ingress',
      metadata: { name: `${name}-ingress`, namespace: ns },
      spec: {
        rules: [
          {
            host: cfg.host.trim() || 'app.example.com',
            http: { paths: [{ path: '/', pathType: 'Prefix', backend: { service: { name: `${name}-svc`, port: { number: 80 } } } }] },
          },
        ],
      },
    })
  }

  return docs.map((d) => dumpYaml(d, { noRefs: true })).join('---\n')
}

export function generateGithubActionsYaml(stack: CiStack): string {
  if (stack === 'node') {
    return `name: CI\non:\n  push:\n    branches: [main]\n  pull_request:\n    branches: [main]\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 22\n          cache: npm\n      - run: npm ci\n      - run: npm run lint && npm run build && npm test`
  }
  if (stack === 'laravel') {
    return `name: Laravel CI\non:\n  push:\n    branches: [main]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: shivammathur/setup-php@v2\n        with:\n          php-version: '8.3'\n      - run: composer install --no-interaction --prefer-dist\n      - run: php artisan test`
  }
  return `name: Docker Build & Push\non:\n  push:\n    branches: [main]\njobs:\n  docker:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: docker/login-action@v3\n        with:\n          username: \${{ secrets.DOCKER_USER }}\n          password: \${{ secrets.DOCKER_TOKEN }}\n      - uses: docker/build-push-action@v6\n        with:\n          push: true\n          tags: \${{ secrets.DOCKER_USER }}/app:latest`
}

export function generateGitlabCiYaml(stack: CiStack): string {
  if (stack === 'node') {
    return `image: node:22-alpine\nstages:\n  - test\n  - build\n\ntest:\n  stage: test\n  script:\n    - npm ci\n    - npm run lint\n    - npm test\n\nbuild:\n  stage: build\n  script:\n    - npm ci\n    - npm run build`
  }
  if (stack === 'laravel') {
    return `image: php:8.3-cli\nstages:\n  - test\n\nphpunit:\n  stage: test\n  script:\n    - composer install --no-interaction\n    - php artisan test`
  }
  return `image: docker:27\nservices:\n  - docker:27-dind\nstages:\n  - package\n\nbuild_image:\n  stage: package\n  script:\n    - docker build -t $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA .\n    - docker push $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA`
}
