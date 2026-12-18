import { dump as dumpYaml } from 'js-yaml'
import type { ComposeConfig } from '../types/infra'

export function generateDockerCompose(cfg: ComposeConfig): string {
  const services: Record<string, unknown> = {}
  const volumes: Record<string, unknown> = {}
  const prefix = cfg.projectName.trim() || 'devforge'
  const hc = Boolean(cfg.includeHealthchecks)
  const useEnv = Boolean(cfg.useEnvFile)

  if (cfg.services.includes('app')) {
    const dependsOn: Record<string, unknown> = {}
    for (const dep of ['postgres', 'mysql', 'mariadb', 'mongodb', 'redis', 'rabbitmq'] as const) {
      if (cfg.services.includes(dep)) {
        dependsOn[dep] = hc ? { condition: 'service_healthy' } : { condition: 'service_started' }
      }
    }
    services.app = {
      build: {
        context: cfg.appBuildContext?.trim() || '.',
        ...(cfg.appDockerfile?.trim() ? { dockerfile: cfg.appDockerfile.trim() } : {}),
      },
      image: cfg.appImage || `${prefix}-app:latest`,
      container_name: `${prefix}-app`,
      ports: [`${cfg.appPort}:${cfg.appPort}`],
      ...(useEnv ? { env_file: ['.env'] } : { environment: ['NODE_ENV=production'] }),
      restart: cfg.restartPolicy,
      ...(Object.keys(dependsOn).length > 0 ? { depends_on: dependsOn } : {}),
      ...(cfg.resourceLimits ? { deploy: { resources: { limits: { cpus: '1.0', memory: '512M' } } } } : {}),
    }
  }
  if (cfg.services.includes('postgres')) {
    services.postgres = {
      image: 'postgres:16-alpine', container_name: `${prefix}-postgres`, ports: ['5432:5432'],
      environment: useEnv ? ['POSTGRES_DB=${DB_DATABASE:-app}', 'POSTGRES_USER=${DB_USER:-app}', 'POSTGRES_PASSWORD=${DB_PASSWORD:-changeme}'] : ['POSTGRES_DB=app', 'POSTGRES_USER=app', 'POSTGRES_PASSWORD=secret'],
      volumes: ['pg_data:/var/lib/postgresql/data'], restart: cfg.restartPolicy,
      ...(hc ? { healthcheck: { test: ['CMD-SHELL', 'pg_isready -U ${DB_USER:-app}'], interval: '10s', timeout: '5s', retries: 5 } } : {}),
    }
    volumes.pg_data = {}
  }
  if (cfg.services.includes('mysql') || cfg.services.includes('mariadb')) {
    const isMaria = cfg.services.includes('mariadb') && !cfg.services.includes('mysql')
    const key = isMaria ? 'mariadb' : 'mysql'
    services[key] = {
      image: isMaria ? 'mariadb:11' : 'mysql:8.4', container_name: `${prefix}-${key}`, ports: ['3306:3306'],
      environment: useEnv ? ['MYSQL_DATABASE=${DB_DATABASE:-app}', 'MYSQL_ROOT_PASSWORD=${DB_PASSWORD:-changeme}'] : ['MYSQL_DATABASE=app', 'MYSQL_ROOT_PASSWORD=secret'],
      volumes: [`${key}_data:/var/lib/mysql`], restart: cfg.restartPolicy,
      ...(hc ? { healthcheck: { test: ['CMD', 'mysqladmin', 'ping', '-h', 'localhost'], interval: '10s', timeout: '5s', retries: 5 } } : {}),
    }
    volumes[`${key}_data`] = {}
  }
  if (cfg.services.includes('mongodb')) {
    services.mongodb = {
      image: 'mongo:7', container_name: `${prefix}-mongodb`, ports: ['27017:27017'],
      environment: useEnv ? ['MONGO_INITDB_ROOT_USERNAME=${MONGO_USER:-root}', 'MONGO_INITDB_ROOT_PASSWORD=${MONGO_PASSWORD:-changeme}'] : ['MONGO_INITDB_ROOT_USERNAME=root', 'MONGO_INITDB_ROOT_PASSWORD=secret'],
      volumes: ['mongo_data:/data/db'], restart: cfg.restartPolicy,
      ...(hc ? { healthcheck: { test: ['CMD', 'mongosh', '--eval', "db.adminCommand('ping')"], interval: '10s', timeout: '5s', retries: 5 } } : {}),
    }
    volumes.mongo_data = {}
  }
  if (cfg.services.includes('redis')) {
    services.redis = {
      image: 'redis:7-alpine', container_name: `${prefix}-redis`, ports: ['6379:6379'],
      volumes: ['redis_data:/data'], restart: cfg.restartPolicy,
      ...(hc ? { healthcheck: { test: ['CMD', 'redis-cli', 'ping'], interval: '10s', timeout: '3s', retries: 5 } } : {}),
    }
    volumes.redis_data = {}
  }
  if (cfg.services.includes('rabbitmq')) {
    services.rabbitmq = {
      image: 'rabbitmq:3-management-alpine', container_name: `${prefix}-rabbitmq`, ports: ['5672:5672', '15672:15672'],
      environment: ['RABBITMQ_DEFAULT_USER=${RABBITMQ_USER:-guest}', 'RABBITMQ_DEFAULT_PASS=${RABBITMQ_PASS:-guest}'],
      restart: cfg.restartPolicy,
      ...(hc ? { healthcheck: { test: ['CMD', 'rabbitmq-diagnostics', '-q', 'ping'], interval: '15s', timeout: '5s', retries: 5 } } : {}),
    }
  }
  if (cfg.services.includes('minio')) {
    services.minio = {
      image: 'minio/minio:latest', container_name: `${prefix}-minio`, command: 'server /data --console-address ":9001"',
      ports: ['9000:9000', '9001:9001'],
      environment: ['MINIO_ROOT_USER=${MINIO_USER:-minioadmin}', 'MINIO_ROOT_PASSWORD=${MINIO_PASSWORD:-minioadmin}'],
      volumes: ['minio_data:/data'], restart: cfg.restartPolicy,
    }
    volumes.minio_data = {}
  }
  if (cfg.services.includes('mailpit')) {
    services.mailpit = { image: 'axllent/mailpit:latest', container_name: `${prefix}-mailpit`, ports: ['1025:1025', '8025:8025'], restart: cfg.restartPolicy }
  }
  if (cfg.services.includes('adminer')) {
    services.adminer = { image: 'adminer:latest', container_name: `${prefix}-adminer`, ports: ['8081:8080'], restart: cfg.restartPolicy }
  }
  if (cfg.services.includes('nginx')) {
    services.nginx = { image: 'nginx:1.27-alpine', container_name: `${prefix}-nginx`, ports: ['80:80'], volumes: ['./nginx.conf:/etc/nginx/conf.d/default.conf:ro'], restart: cfg.restartPolicy }
  }
  if (cfg.namedNetwork) {
    Object.values(services).forEach((svc) => { (svc as Record<string, unknown>).networks = [`${prefix}_net`] })
  }
  return dumpYaml({
    services,
    ...(Object.keys(volumes).length > 0 ? { volumes } : {}),
    ...(cfg.namedNetwork ? { networks: { [`${prefix}_net`]: { driver: 'bridge' } } } : {}),
  }, { noRefs: true })
}

export function generateComposeEnv(cfg: ComposeConfig): string {
  const lines = ['APP_ENV=production', `APP_PORT=${cfg.appPort}`]
  if (cfg.services.some((s) => ['postgres', 'mysql', 'mariadb'].includes(s))) {
    lines.push('DB_DATABASE=app', 'DB_USER=app', 'DB_PASSWORD=change_me_strong_password')
  }
  if (cfg.services.includes('mongodb')) lines.push('MONGO_USER=root', 'MONGO_PASSWORD=change_me_strong_password')
  if (cfg.services.includes('rabbitmq')) lines.push('RABBITMQ_USER=devforge', 'RABBITMQ_PASS=change_me_strong_password')
  if (cfg.services.includes('minio')) lines.push('MINIO_USER=minioadmin', 'MINIO_PASSWORD=change_me_strong_password')
  return lines.join('\n')
}
