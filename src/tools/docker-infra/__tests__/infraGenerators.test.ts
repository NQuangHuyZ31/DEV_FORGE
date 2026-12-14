import { describe, it, expect } from 'vitest'
import { generateDockerCommand, generateDockerCompose, generateDockerfile } from '../utils/dockerGenerators'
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
})
