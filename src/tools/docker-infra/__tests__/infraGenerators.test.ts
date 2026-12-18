import { describe, it, expect } from 'vitest'
import { generateComposeEnv, generateDockerCommand, generateDockerCompose, generateDockerfile, generateDockerignore } from '../utils/dockerGenerators'
import { generateWebServerConfig } from '../utils/webServerGenerators'
import { generateGithubActionsYaml, generateGitlabCiYaml, generateKubernetesYaml } from '../utils/k8sCiGenerators'

describe('Docker & Infra Generators', () => {
  it('generates multi-stage Node Dockerfile with non-root user and healthcheck', () => {
    const df = generateDockerfile({
      stack: 'node',
      version: '22-alpine',
      port: 3000,
      workdir: '/app',
      multiStage: true,
      nonRoot: true,
      healthcheck: true,
    })
    expect(df).toContain('FROM node:22-alpine AS builder')
    expect(df).toContain('USER node')
    expect(df).toContain('HEALTHCHECK')
    expect(df).toContain('EXPOSE 3000')
  })

  it('generates Docker Compose YAML with selected services and volumes', () => {
    const compose = generateDockerCompose({
      projectName: 'myapi',
      appImage: 'myapi:1.0',
      appPort: 8080,
      services: ['app', 'postgres', 'redis'],
      restartPolicy: 'unless-stopped',
    })
    expect(compose).toContain('myapi-postgres')
    expect(compose).toContain('pg_data')
    expect(compose).toContain('redis:7-alpine')
  })

  it('generates Docker run command with flags', () => {
    const cmd = generateDockerCommand({
      action: 'run',
      imageOrContainer: 'nginx',
      tag: 'alpine',
      containerName: 'web',
      hostPort: '8080',
      containerPort: '80',
      volume: '',
      envPair: 'ENV=prod',
      detached: true,
      removeOnExit: true,
      interactive: false,
    })
    expect(cmd).toBe('docker run -d --rm --name web -p 8080:80 -e ENV=prod nginx:alpine')
  })

  it('generates Nginx and Apache configs', () => {
    const nginx = generateWebServerConfig({
      kind: 'nginx',
      mode: 'spa',
      domain: 'devforge.dev',
      upstreamPort: 80,
      rootPath: '/var/www/dist',
      enableSsl: true,
      enableGzip: true,
      enableCors: true,
    })
    expect(nginx).toContain('try_files $uri $uri/ /index.html;')
    expect(nginx).toContain('listen 443 ssl http2;')

    const apache = generateWebServerConfig({
      kind: 'apache',
      mode: 'proxy',
      domain: 'api.devforge.dev',
      upstreamPort: 8000,
      rootPath: '/var/www',
      enableSsl: false,
      enableGzip: false,
      enableCors: false,
    })
    expect(apache).toContain('ProxyPass / http://127.0.0.1:8000/')
  })

  it('generates Kubernetes manifests, GitHub Actions, and GitLab CI YAML', () => {
    const k8s = generateKubernetesYaml({
      appName: 'web',
      namespace: 'prod',
      image: 'web:latest',
      replicas: 3,
      port: 80,
      host: 'web.dev',
      includeIngress: true,
    })
    expect(k8s).toContain('kind: Deployment')
    expect(k8s).toContain('kind: Service')
    expect(k8s).toContain('kind: Ingress')

    expect(generateGithubActionsYaml('laravel')).toContain('php artisan test')
    expect(generateGitlabCiYaml('docker')).toContain('docker build')
  })

  it('generates Next.js pnpm Dockerfile, Rust Dockerfile, and .dockerignore', () => {
    const nextDf = generateDockerfile({
      stack: 'node', version: '22-alpine', port: 3000, workdir: '/app',
      multiStage: true, nonRoot: true, healthcheck: false,
      preset: 'nextjs', packageManager: 'pnpm',
    })
    expect(nextDf).toContain('pnpm install --frozen-lockfile')
    expect(nextDf).toContain('.next/standalone')
    expect(nextDf).toContain('CMD ["node", "server.js"]')

    const rustDf = generateDockerfile({
      stack: 'rust', version: '1.83-slim', port: 8080, workdir: '/app',
      multiStage: true, nonRoot: true, healthcheck: false,
    })
    expect(rustDf).toContain('cargo build --release')
    expect(generateDockerignore('node')).toContain('node_modules')
  })

  it('generates Compose with MongoDB, MinIO, service_healthy depends_on, and .env file', () => {
    const compose = generateDockerCompose({
      projectName: 'stack', appImage: 'stack:1.0', appPort: 3000,
      services: ['app', 'postgres', 'mongodb', 'minio'], restartPolicy: 'unless-stopped',
      includeHealthchecks: true, useEnvFile: true,
    })
    expect(compose).toContain('condition: service_healthy')
    expect(compose).toContain('mongo:7')
    expect(compose).toContain('minio/minio:latest')
    const env = generateComposeEnv({
      projectName: 'stack', appImage: 'stack:1.0', appPort: 3000,
      services: ['app', 'postgres', 'mongodb', 'minio'], restartPolicy: 'unless-stopped',
    })
    expect(env).toContain('DB_PASSWORD=')
    expect(env).toContain('MINIO_USER=')
  })

  it('generates Nginx hybrid SPA+API with WebSocket, Security Headers, and K8s HPA/Probes/TLS', () => {
    const nginx = generateWebServerConfig({
      kind: 'nginx', mode: 'hybrid', domain: 'app.dev', upstreamPort: 8000,
      rootPath: '/var/www/dist', enableSsl: true, enableGzip: true, enableCors: false,
      apiPrefix: '/api', enableWebSocket: true, enableSecurityHeaders: true, maxBodySizeMb: 25,
    })
    expect(nginx).toContain('location /api/ {')
    expect(nginx).toContain('proxy_set_header Upgrade $http_upgrade;')
    expect(nginx).toContain('client_max_body_size 25M;')
    expect(nginx).toContain('Strict-Transport-Security')

    const k8s = generateKubernetesYaml({
      appName: 'api', namespace: 'prod', image: 'api:1.0', replicas: 2, port: 8000,
      host: 'api.dev', includeIngress: true, includeProbes: true, includeResources: true,
      includeHpa: true, includeConfigMap: true, enableTls: true,
    })
    expect(k8s).toContain('kind: HorizontalPodAutoscaler')
    expect(k8s).toContain('kind: ConfigMap')
    expect(k8s).toContain('livenessProbe')
    expect(k8s).toContain('cert-manager.io/cluster-issuer')

    const gh = generateGithubActionsYaml({ stack: 'node', branch: 'release', nodeManager: 'pnpm', deployTarget: 'ssh' })
    expect(gh).toContain('branches: [release]')
    expect(gh).toContain('pnpm run build')
    expect(gh).toContain('Deploy via SSH')

    expect(generateDockerCommand({
      action: 'compose-up', imageOrContainer: '', tag: '', containerName: '',
      hostPort: '', containerPort: '', volume: '', envPair: '',
      detached: true, removeOnExit: false, interactive: false,
    })).toBe('docker compose up -d --build')
  })
})
