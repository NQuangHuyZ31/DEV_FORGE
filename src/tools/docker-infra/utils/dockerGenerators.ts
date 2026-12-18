import type { DockerCommandConfig } from '../types/infra'

export { generateDockerfile, generateDockerignore } from './dockerfileGenerator'
export { generateDockerCompose, generateComposeEnv } from './composeGenerator'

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
    return `docker run ${flags.join(' ')} ${target}${cfg.tag ? `:${cfg.tag}` : ''}`.replace(/\s+/g, ' ').trim()
  }
  if (cfg.action === 'build') return `docker build -t ${target}:${cfg.tag || 'latest'} .`
  if (cfg.action === 'exec') return `docker exec ${cfg.interactive ? '-it' : ''} ${cfg.containerName || target} sh`.replace(/\s+/g, ' ').trim()
  if (cfg.action === 'logs') return `docker logs -f --tail 200 ${cfg.containerName || target}`
  if (cfg.action === 'cp') return `docker cp ${cfg.volume || './local-file.txt'} ${cfg.containerName || target}:/app/`
  if (cfg.action === 'compose-up') return `docker compose up ${cfg.detached ? '-d ' : ''}--build`.replace(/\s+/g, ' ').trim()
  if (cfg.action === 'compose-down') return `docker compose down${cfg.removeOnExit ? ' -v --remove-orphans' : ''}`
  if (cfg.action === 'compose-logs') return `docker compose logs -f --tail 100 ${cfg.containerName || ''}`.trim()
  return 'docker system prune -af --volumes'
}
