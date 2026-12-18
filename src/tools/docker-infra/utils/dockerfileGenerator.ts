import type { DockerfileConfig, DockerfileStack } from '../types/infra'

function parsePairs(raw?: string): string[] {
  return (raw ?? '').split('\n').map((s) => s.trim()).filter(Boolean)
}

function appendExtras(lines: string[], cfg: DockerfileConfig, isAlpine: boolean): void {
  const pkgs = cfg.systemPackages?.trim()
  if (pkgs) {
    lines.push(isAlpine ? `RUN apk add --no-cache ${pkgs}` : `RUN apt-get update && apt-get install -y --no-install-recommends ${pkgs} && rm -rf /var/lib/apt/lists/*`)
  }
  for (const arg of parsePairs(cfg.buildArgs)) lines.push(`ARG ${arg}`)
  for (const env of parsePairs(cfg.envVars)) lines.push(`ENV ${env}`)
}

function buildNodeLines(cfg: DockerfileConfig, workdir: string): string[] {
  const pm = cfg.packageManager ?? 'npm'
  const installCmd = pm === 'pnpm' ? 'corepack enable && pnpm install --frozen-lockfile' : pm === 'yarn' ? 'corepack enable && yarn install --frozen-lockfile' : pm === 'bun' ? 'npm i -g bun && bun install --frozen-lockfile' : 'npm ci'
  const prodCmd = pm === 'pnpm' ? 'corepack enable && pnpm install --prod --frozen-lockfile' : pm === 'yarn' ? 'corepack enable && yarn install --production --frozen-lockfile' : pm === 'bun' ? 'bun install --production' : 'npm ci --omit=dev'
  const copyLock = pm === 'pnpm' ? 'COPY package*.json pnpm-lock.yaml* ./' : pm === 'yarn' ? 'COPY package.json yarn.lock* ./' : pm === 'bun' ? 'COPY package.json bun.lock* ./' : 'COPY package*.json ./'
  const lines: string[] = []

  if (cfg.preset === 'vite-nginx') {
    lines.push(`FROM node:${cfg.version} AS builder`, `WORKDIR ${workdir}`, copyLock, `RUN ${installCmd}`, 'COPY . .', `RUN ${pm === 'npm' ? 'npm run build' : `${pm} run build`}`, '')
    lines.push('FROM nginx:1.27-alpine', `COPY --from=builder ${workdir}/dist /usr/share/nginx/html`, 'EXPOSE 80', 'CMD ["nginx", "-g", "daemon off;"]')
    return lines
  }
  if (cfg.multiStage) {
    lines.push(`FROM node:${cfg.version} AS builder`, `WORKDIR ${workdir}`, copyLock, `RUN ${installCmd}`, 'COPY . .', `RUN ${pm === 'npm' ? 'npm run build' : `${pm} run build`}`, '')
    lines.push(`FROM node:${cfg.version} AS runner`, `WORKDIR ${workdir}`, 'ENV NODE_ENV=production')
    if (cfg.preset === 'nextjs') {
      lines.push(`COPY --from=builder ${workdir}/.next/standalone ./`, `COPY --from=builder ${workdir}/.next/static ./.next/static`, `COPY --from=builder ${workdir}/public ./public`)
    } else {
      lines.push(`COPY --from=builder ${workdir}/dist ./dist`, `COPY --from=builder ${workdir}/package*.json ./`, `RUN ${prodCmd}`)
    }
  } else {
    lines.push(`FROM node:${cfg.version}`, `WORKDIR ${workdir}`, copyLock, `RUN ${installCmd}`, 'COPY . .')
  }
  appendExtras(lines, cfg, cfg.version.includes('alpine'))
  if (cfg.nonRoot) lines.push('USER node')
  lines.push(`EXPOSE ${cfg.port}`)
  if (cfg.healthcheck) lines.push(`HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:${cfg.port}/health || exit 1`)
  lines.push(cfg.customCmd?.trim() || (cfg.preset === 'nextjs' ? 'CMD ["node", "server.js"]' : 'CMD ["npm", "run", "start"]'))
  return lines
}

export function generateDockerfile(cfg: DockerfileConfig): string {
  const workdir = cfg.workdir.trim() || '/app'
  const isAlpine = cfg.version.includes('alpine')
  const lines: string[] = []

  if (cfg.stack === 'node') return buildNodeLines(cfg, workdir).join('\n')

  if (cfg.stack === 'php') {
    lines.push(`FROM php:${cfg.version}`, `WORKDIR ${workdir}`)
    if (cfg.preset === 'laravel') {
      lines.push(isAlpine ? 'RUN apk add --no-cache libpq-dev libzip-dev icu-dev && docker-php-ext-install pdo_pgsql pdo_mysql mbstring intl zip opcache' : 'RUN apt-get update && apt-get install -y libpq-dev libzip-dev && docker-php-ext-install pdo_pgsql pdo_mysql zip opcache')
    } else {
      lines.push('RUN docker-php-ext-install pdo pdo_pgsql opcache')
    }
    lines.push('COPY --from=composer:2 /usr/bin/composer /usr/bin/composer', 'COPY . .', 'RUN composer install --no-dev --optimize-autoloader')
    appendExtras(lines, cfg, isAlpine)
    if (cfg.nonRoot) lines.push('USER www-data')
    lines.push(`EXPOSE ${cfg.port}`, cfg.customCmd?.trim() || 'CMD ["php-fpm"]')
  } else if (cfg.stack === 'python') {
    const pm = cfg.packageManager === 'uv' || cfg.packageManager === 'poetry' ? cfg.packageManager : 'pip'
    lines.push(`FROM python:${cfg.version}`, `WORKDIR ${workdir}`, 'ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1')
    if (pm === 'uv') lines.push('RUN pip install --no-cache-dir uv', 'COPY pyproject.toml uv.lock* ./', 'RUN uv sync --frozen --no-dev')
    else if (pm === 'poetry') lines.push('RUN pip install --no-cache-dir poetry', 'COPY pyproject.toml poetry.lock* ./', 'RUN poetry config virtualenvs.create false && poetry install --only main')
    else lines.push('COPY requirements.txt ./', 'RUN pip install --no-cache-dir -r requirements.txt')
    lines.push('COPY . .')
    appendExtras(lines, cfg, isAlpine)
    if (cfg.nonRoot) lines.push('RUN adduser --disabled-password appuser && USER appuser')
    lines.push(`EXPOSE ${cfg.port}`)
    if (cfg.healthcheck) lines.push(`HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:${cfg.port}/health')" || exit 1`)
    lines.push(cfg.customCmd?.trim() || (cfg.preset === 'django' ? `CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:${cfg.port}"]` : `CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "${cfg.port}"]`))
  } else if (cfg.stack === 'go') {
    lines.push(`FROM golang:${cfg.version} AS builder`, `WORKDIR ${workdir}`, 'COPY go.* ./', 'RUN go mod download', 'COPY . .', 'RUN CGO_ENABLED=0 go build -ldflags="-s -w" -o server .', '')
    lines.push('FROM alpine:3.20', `WORKDIR ${workdir}`, `COPY --from=builder ${workdir}/server ./server`)
    appendExtras(lines, cfg, true)
    if (cfg.nonRoot) lines.push('RUN adduser -D appuser', 'USER appuser')
    lines.push(`EXPOSE ${cfg.port}`, cfg.customCmd?.trim() || 'CMD ["./server"]')
  } else if (cfg.stack === 'rust') {
    lines.push(`FROM rust:${cfg.version} AS builder`, `WORKDIR ${workdir}`, 'COPY Cargo.* ./', 'COPY src ./src', 'RUN cargo build --release', '')
    lines.push('FROM debian:bookworm-slim', `WORKDIR ${workdir}`, `COPY --from=builder ${workdir}/target/release/app ./app`)
    appendExtras(lines, cfg, false)
    if (cfg.nonRoot) lines.push('RUN useradd -m appuser && USER appuser')
    lines.push(`EXPOSE ${cfg.port}`, cfg.customCmd?.trim() || 'CMD ["./app"]')
  } else if (cfg.stack === 'java') {
    const isGradle = cfg.preset === 'spring-gradle'
    lines.push(`FROM ${isGradle ? 'gradle:8-jdk21-alpine' : 'maven:3.9-eclipse-temurin-21-alpine'} AS builder`, `WORKDIR ${workdir}`, 'COPY . .', isGradle ? 'RUN gradle bootJar --no-daemon' : 'RUN mvn clean package -DskipTests', '')
    lines.push('FROM eclipse-temurin:21-jre-alpine', `WORKDIR ${workdir}`, `COPY --from=builder ${workdir}/${isGradle ? 'build/libs/*.jar' : 'target/*.jar'} app.jar`)
    appendExtras(lines, cfg, true)
    if (cfg.nonRoot) lines.push('RUN adduser -D appuser && USER appuser')
    lines.push(`EXPOSE ${cfg.port}`, cfg.customCmd?.trim() || 'ENTRYPOINT ["java", "-jar", "app.jar"]')
  } else {
    lines.push(`FROM nginx:${cfg.version}`, 'COPY dist/ /usr/share/nginx/html/', `EXPOSE ${cfg.port}`, cfg.customCmd?.trim() || 'CMD ["nginx", "-g", "daemon off;"]')
  }
  return lines.join('\n')
}

export function generateDockerignore(stack: DockerfileStack): string {
  const common = ['.git', '.gitignore', '.env', '.env.*', 'Dockerfile*', 'docker-compose*.yml', 'README.md', '*.log']
  const byStack: Record<DockerfileStack, string[]> = {
    node: ['node_modules', 'dist', '.next', 'coverage'],
    php: ['vendor', 'storage/*.key', 'node_modules'],
    python: ['__pycache__', '*.pyc', '.venv', 'venv', '.pytest_cache'],
    go: ['bin', 'tmp'],
    rust: ['target'],
    java: ['target', 'build', '.gradle'],
    nginx: ['node_modules', '.git'],
  }
  return [...common, ...byStack[stack]].join('\n')
}
