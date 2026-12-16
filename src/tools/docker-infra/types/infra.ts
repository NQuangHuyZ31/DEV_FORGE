export type DockerfileStack = 'node' | 'php' | 'python' | 'go' | 'nginx'

export interface DockerfileConfig {
  stack: DockerfileStack
  version: string
  port: number
  workdir: string
  multiStage: boolean
  nonRoot: boolean
  healthcheck: boolean
}

export type ComposeServiceKey = 'app' | 'postgres' | 'mysql' | 'redis' | 'nginx'

export interface ComposeConfig {
  projectName: string
  appImage: string
  appPort: number
  services: ComposeServiceKey[]
  restartPolicy: 'unless-stopped' | 'always' | 'no'
  includeHealthchecks?: boolean
  namedNetwork?: boolean
}

export type DockerCliAction = 'run' | 'build' | 'exec' | 'logs' | 'prune'

export interface DockerCommandConfig {
  action: DockerCliAction
  imageOrContainer: string
  tag: string
  containerName: string
  hostPort: string
  containerPort: string
  volume: string
  envPair: string
  detached: boolean
  removeOnExit: boolean
  interactive: boolean
}

export type WebServerKind = 'nginx' | 'apache'
export type WebServerMode = 'proxy' | 'spa' | 'php'

export interface WebServerConfig {
  kind: WebServerKind
  mode: WebServerMode
  domain: string
  upstreamPort: number
  rootPath: string
  enableSsl: boolean
  enableGzip: boolean
  enableCors: boolean
}

export type K8sCiKind = 'k8s' | 'github' | 'gitlab'

export interface K8sConfig {
  appName: string
  namespace: string
  image: string
  replicas: number
  port: number
  host: string
  includeIngress: boolean
}

export type CiStack = 'node' | 'laravel' | 'docker'
