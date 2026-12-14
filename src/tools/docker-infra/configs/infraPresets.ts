import type { ComposeServiceKey, DockerfileStack } from '../types/infra'

export const DOCKERFILE_STACK_DEFAULTS: Record<DockerfileStack, { label: string; version: string; port: number }> = {
  node: { label: 'Node.js / Vite SPA', version: '22-alpine', port: 3000 },
  php: { label: 'PHP 8.3 / Laravel', version: '8.3-fpm-alpine', port: 9000 },
  python: { label: 'Python / FastAPI', version: '3.12-slim', port: 8000 },
  go: { label: 'Go Binary', version: '1.23-alpine', port: 8080 },
  nginx: { label: 'Static Nginx', version: '1.27-alpine', port: 80 },
}

export const COMPOSE_SERVICE_OPTIONS: Array<{ value: ComposeServiceKey; label: string }> = [
  { value: 'app', label: 'App Container' },
  { value: 'postgres', label: 'PostgreSQL 16' },
  { value: 'mysql', label: 'MySQL 8.4' },
  { value: 'redis', label: 'Redis 7' },
  { value: 'nginx', label: 'Nginx Reverse Proxy' },
]
