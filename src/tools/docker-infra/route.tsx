import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderDockerInfra = createLazyRenderer(() =>
  import('./DockerInfraTool').then((m) => m.DockerInfraTool),
)

export const dockerInfraRoute: ToolRouteModule = {
  metadata: {
    id: 'docker-infra',
    path: '/docker-infra',
    code: 'D-01',
    name: 'Docker & Infra Suite',
    shortName: 'Docker & Infra',
    description: 'Generate Dockerfiles, Docker Compose, Docker CLI, Nginx/Apache configs, Kubernetes YAML, GitHub Actions, and GitLab CI.',
    category: 'devops',
    icon: 'CloudServerOutlined',
    tags: ['docker', 'dockerfile', 'compose', 'kubernetes', 'k8s', 'nginx', 'apache', 'github actions', 'gitlab ci'],
    badge: 'DevOps',
    children: [
      { key: 'dockerfile', path: '/docker-infra', label: 'Dockerfile' },
      { key: 'compose', path: '/docker-infra/compose', label: 'Docker Compose' },
      { key: 'commands', path: '/docker-infra/commands', label: 'Docker Commands' },
      { key: 'web-server', path: '/docker-infra/web-server', label: 'Nginx & Apache' },
      { key: 'k8s-ci', path: '/docker-infra/k8s-ci', label: 'Kubernetes & CI/CD' },
    ],
  },
  render: () => renderDockerInfra(),
}
