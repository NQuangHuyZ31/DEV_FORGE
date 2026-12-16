import { dump as dumpYaml } from 'js-yaml'
import type { ComposeConfig, DockerCommandConfig, DockerfileConfig } from '../types/infra'

export function generateDockerfile(cfg: DockerfileConfig): string {
  const lines: string[] = []
  const workdir = cfg.workdir.trim() || '/app'

  if (cfg.stack === 'node') {
    if (cfg.multiStage) {
      lines.push(`FROM node:${cfg.version} AS builder`, `WORKDIR ${workdir}`, 'COPY package*.json ./', 'RUN npm ci', 'COPY . .', 'RUN npm run build', '')
      lines.push(`FROM node:${cfg.version} AS runner`, `WORKDIR ${workdir}`, 'ENV NODE_ENV=production')
      lines.push('COPY --from=builder /app/dist ./dist', 'COPY --from=builder /app/package*.json ./', 'RUN npm ci --omit=dev')
    } else {
      lines.push(`FROM node:${cfg.version}`, `WORKDIR ${workdir}`, 'COPY package*.json ./', 'RUN npm ci', 'COPY . .')
    }
    if (cfg.nonRoot) lines.push('USER node')
    lines.push(`EXPOSE ${cfg.port}`)
    if (cfg.healthcheck) lines.push(`HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:${cfg.port}/health || exit 1`)
    lines.push('CMD ["npm", "run", "start"]')
  } else if (cfg.stack === 'php') {
    lines.push(`FROM php:${cfg.version}`, `WORKDIR ${workdir}`)
    lines.push('RUN docker-php-ext-install pdo pdo_pgsql opcache')
    lines.push('COPY --from=composer:2 /usr/bin/composer /usr/bin/composer', 'COPY . .', 'RUN composer install --no-dev --optimize-autoloader')
    if (cfg.nonRoot) lines.push('USER www-data')
    lines.push(`EXPOSE ${cfg.port}`, 'CMD ["php-fpm"]')
  } else if (cfg.stack === 'python') {
    lines.push(`FROM python:${cfg.version}`, `WORKDIR ${workdir}`, 'COPY requirements.txt ./', 'RUN pip install --no-cache-dir -r requirements.txt', 'COPY . .')
    if (cfg.nonRoot) lines.push('RUN adduser --disabled-password appuser && USER appuser')
    lines.push(`EXPOSE ${cfg.port}`)
    if (cfg.healthcheck) lines.push(`HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:${cfg.port}/health')" || exit 1`)
    lines.push(`CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "${cfg.port}"]`)
  } else if (cfg.stack === 'go') {
    lines.push(`FROM golang:${cfg.version} AS builder`, `WORKDIR ${workdir}`, 'COPY go.* ./', 'RUN go mod download', 'COPY . .', 'RUN CGO_ENABLED=0 go build -o server .', '')
    lines.push('FROM alpine:3.20', `WORKDIR ${workdir}`, 'COPY --from=builder /app/server ./server')
    if (cfg.nonRoot) lines.push('RUN adduser -D appuser', 'USER appuser')
    lines.push(`EXPOSE ${cfg.port}`, 'CMD ["./server"]')
  } else {
    lines.push(`FROM nginx:${cfg.version}`, 'COPY dist/ /usr/share/nginx/html/', `EXPOSE ${cfg.port}`, 'CMD ["nginx", "-g", "daemon off;"]')
  }

  return lines.join('\n')
}

export function generateDockerCompose(cfg: ComposeConfig): string {
  const services: Record<string, unknown> = {}
  const volumes: Record<string, unknown> = {}
  const prefix = cfg.projectName.trim() || 'devforge'

  if (cfg.services.includes('app')) {
    services.app = {
      build: '.',
      image: cfg.appImage || `${prefix}-app:latest`,
      container_name: `${prefix}-app`,
      ports: [`${cfg.appPort}:${cfg.appPort}`],
      environment: ['NODE_ENV=production'],
      restart: cfg.restartPolicy,
      ...(cfg.services.includes('postgres') ? { depends_on: ['postgres'] } : {}),
    }
  }
  if (cfg.services.includes('postgres')) {
    services.postgres = {
      image: 'postgres:16-alpine',
      container_name: `${prefix}-postgres`,
      ports: ['5432:5432'],
      environment: ['POSTGRES_DB=app', 'POSTGRES_USER=app', 'POSTGRES_PASSWORD=secret'],
      volumes: ['pg_data:/var/lib/postgresql/data'],
      restart: cfg.restartPolicy,
      ...(cfg.includeHealthchecks ? { healthcheck: { test: ['CMD-SHELL', 'pg_isready -U app'], interval: '10s', timeout: '5s', retries: 5 } } : {}),
    }
    volumes.pg_data = {}
  }
  if (cfg.services.includes('mysql')) {
    services.mysql = {
      image: 'mysql:8.4',
      container_name: `${prefix}-mysql`,
      ports: ['3306:3306'],
      environment: ['MYSQL_DATABASE=app', 'MYSQL_ROOT_PASSWORD=secret'],
      volumes: ['mysql_data:/var/lib/mysql'],
      restart: cfg.restartPolicy,
    }
    volumes.mysql_data = {}
  }
  if (cfg.services.includes('redis')) {
    services.redis = {
      image: 'redis:7-alpine',
      container_name: `${prefix}-redis`,
      ports: ['6379:6379'],
      restart: cfg.restartPolicy,
      ...(cfg.includeHealthchecks ? { healthcheck: { test: ['CMD', 'redis-cli', 'ping'], interval: '10s', timeout: '3s', retries: 5 } } : {}),
    }
  }
  if (cfg.services.includes('nginx')) {
    services.nginx = {
      image: 'nginx:1.27-alpine',
      container_name: `${prefix}-nginx`,
      ports: ['80:80'],
      volumes: ['./nginx.conf:/etc/nginx/conf.d/default.conf:ro'],
      restart: cfg.restartPolicy,
    }
  }

  if (cfg.namedNetwork) {
    Object.values(services).forEach((svc) => {
      ;(svc as Record<string, unknown>).networks = [`${prefix}_net`]
    })
  }

  return dumpYaml({
    services,
    ...(Object.keys(volumes).length > 0 ? { volumes } : {}),
    ...(cfg.namedNetwork ? { networks: { [`${prefix}_net`]: { driver: 'bridge' } } } : {}),
  }, { noRefs: true })
}

export function generateDockerCommand(cfg: DockerCommandConfig): string {
  const target = cfg.imageOrContainer.trim() || 'devforge-app'
  if (cfg.action === 'run') {
    const flags = [
      cfg.detached ? '-d' : '',
      cfg.removeOnExit ? '--rm' : '',
      cfg.interactive ? '-it' : '',
      cfg.containerName ? `--name ${cfg.containerName}` : '',
      cfg.hostPort && cfg.containerPort ? `-p ${cfg.hostPort}:${cfg.containerPort}` : '',
      cfg.volume ? `-v ${cfg.volume}` : '',
      cfg.envPair ? `-e ${cfg.envPair}` : '',
    ].filter(Boolean)
    return `docker run ${flags.join(' ')} ${target}:${cfg.tag || 'latest'}`.replace(/\s+/g, ' ')
  }
  if (cfg.action === 'build') {
    return `docker build -t ${target}:${cfg.tag || 'latest'} .`
  }
  if (cfg.action === 'exec') {
    return `docker exec ${cfg.interactive ? '-it ' : ''}${cfg.containerName || target} sh`
  }
  if (cfg.action === 'logs') {
    return `docker logs -f --tail 100 ${cfg.containerName || target}`
  }
  return 'docker system prune -af --volumes'
}
