import React from 'react'
import { Tag } from 'antd'
import { useLocation } from 'react-router-dom'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { DockerCommandPanel } from './components/DockerCommandPanel'
import { DockerComposePanel } from './components/DockerComposePanel'
import { DockerfilePanel } from './components/DockerfilePanel'
import { K8sCiPanel } from './components/K8sCiPanel'
import { WebServerPanel } from './components/WebServerPanel'

type InfraSubView = 'dockerfile' | 'compose' | 'commands' | 'web-server' | 'k8s-ci'

function resolveSubView(pathname: string): InfraSubView {
  if (pathname.endsWith('/compose')) return 'compose'
  if (pathname.endsWith('/commands')) return 'commands'
  if (pathname.endsWith('/web-server')) return 'web-server'
  if (pathname.endsWith('/k8s-ci')) return 'k8s-ci'
  return 'dockerfile'
}

const VIEW_LABELS: Record<InfraSubView, string> = {
  dockerfile: 'Dockerfile Generator',
  compose: 'Docker Compose',
  commands: 'Docker CLI',
  'web-server': 'Nginx & Apache',
  'k8s-ci': 'Kubernetes & CI/CD',
}

export const DockerInfraTool: React.FC = () => {
  const { pathname } = useLocation()
  const activeView = resolveSubView(pathname)

  return (
    <div className="tool-container">
      <ToolHeader
        title="Docker & Infra Suite"
        description="Generate Dockerfiles, Docker Compose stacks, Docker CLI commands, Nginx/Apache configs, Kubernetes YAML, and CI/CD pipelines."
        extra={
          <Tag color="cyan" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>
            {VIEW_LABELS[activeView]}
          </Tag>
        }
      />

      {activeView === 'dockerfile' && <DockerfilePanel />}
      {activeView === 'compose' && <DockerComposePanel />}
      {activeView === 'commands' && <DockerCommandPanel />}
      {activeView === 'web-server' && <WebServerPanel />}
      {activeView === 'k8s-ci' && <K8sCiPanel />}
    </div>
  )
}
