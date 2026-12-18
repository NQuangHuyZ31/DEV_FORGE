import type { ComposeServiceKey, DockerfilePreset, DockerfileStack } from '../types/infra'

export const DOCKERFILE_STACK_DEFAULTS: Record<DockerfileStack, { label: string; version: string; port: number }> = {
  node: { label: 'Node.js / TypeScript', version: '22-alpine', port: 3000 },
  php: { label: 'PHP 8.3 / Laravel', version: '8.3-fpm-alpine', port: 9000 },
  python: { label: 'Python / FastAPI / Django', version: '3.12-slim', port: 8000 },
  go: { label: 'Go Binary', version: '1.23-alpine', port: 8080 },
  rust: { label: 'Rust (Cargo)', version: '1.83-slim', port: 8080 },
  java: { label: 'Java / Spring Boot', version: '21-jdk-alpine', port: 8080 },
  nginx: { label: 'Static Nginx SPA', version: '1.27-alpine', port: 80 },
}

export const DOCKERFILE_PRESET_OPTIONS: Partial<Record<DockerfileStack, Array<{ value: DockerfilePreset; label: string }>>> = {
  node: [
    { value: 'default', label: 'Node API / NestJS / Express' },
    { value: 'nextjs', label: 'Next.js (Standalone)' },
    { value: 'vite-nginx', label: 'Vite / React SPA → Nginx' },
  ],
  php: [
    { value: 'default', label: 'PHP-FPM + Composer' },
    { value: 'laravel', label: 'Laravel Production (Extensions + OPcache)' },
  ],
  python: [
    { value: 'default', label: 'FastAPI / Uvicorn' },
    { value: 'django', label: 'Django / Gunicorn' },
  ],
  java: [
    { value: 'spring-maven', label: 'Spring Boot (Maven)' },
    { value: 'spring-gradle', label: 'Spring Boot (Gradle)' },
  ],
}

export const COMPOSE_SERVICE_OPTIONS: Array<{ value: ComposeServiceKey; label: string }> = [
  { value: 'app', label: 'App Container' },
  { value: 'postgres', label: 'PostgreSQL 16' },
  { value: 'mysql', label: 'MySQL 8.4' },
  { value: 'mariadb', label: 'MariaDB 11' },
  { value: 'mongodb', label: 'MongoDB 7' },
  { value: 'redis', label: 'Redis 7' },
  { value: 'rabbitmq', label: 'RabbitMQ 3' },
  { value: 'minio', label: 'MinIO (S3)' },
  { value: 'mailpit', label: 'Mailpit (SMTP)' },
  { value: 'nginx', label: 'Nginx Reverse Proxy' },
  { value: 'adminer', label: 'Adminer DB UI' },
]
