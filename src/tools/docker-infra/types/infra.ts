export type DockerfileStack = 'node' | 'php' | 'python' | 'go' | 'rust' | 'java' | 'nginx'

export type DockerfilePreset =
  | 'default'
  | 'nextjs'
  | 'vite-nginx'
  | 'laravel'
  | 'fastapi'
  | 'django'
  | 'spring-maven'
  | 'spring-gradle'

export type PackageManagerOption = 'npm' | 'pnpm' | 'yarn' | 'bun' | 'pip' | 'uv' | 'poetry'

export interface DockerfileConfig {
  stack: DockerfileStack
  version: string
  port: number
  workdir: string
  multiStage: boolean
  nonRoot: boolean
  healthcheck: boolean
  preset?: DockerfilePreset
  packageManager?: PackageManagerOption
  systemPackages?: string
  buildArgs?: string
  envVars?: string
  customCmd?: string
}

export type ComposeServiceKey =
  | 'app'
  | 'postgres'
  | 'mysql'
  | 'mariadb'
  | 'mongodb'
  | 'redis'
  | 'rabbitmq'
  | 'minio'
  | 'mailpit'
  | 'nginx'
  | 'adminer'

export interface ComposeConfig {
  projectName: string
  appImage: string
  appPort: number
  services: ComposeServiceKey[]
  restartPolicy: 'unless-stopped' | 'always' | 'no'
  includeHealthchecks?: boolean
  namedNetwork?: boolean
  useEnvFile?: boolean
  resourceLimits?: boolean
  appBuildContext?: string
  appDockerfile?: string
}

export type DockerCliAction =
  | 'run'
  | 'build'
  | 'exec'
  | 'logs'
  | 'cp'
  | 'compose-up'
  | 'compose-down'
  | 'compose-logs'
  | 'prune'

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
export type WebServerMode = 'proxy' | 'spa' | 'php' | 'hybrid'

export interface WebServerConfig {
  kind: WebServerKind
  mode: WebServerMode
  domain: string
  upstreamPort: number
  rootPath: string
  enableSsl: boolean
  enableGzip: boolean
  enableCors: boolean
  apiPrefix?: string
  enableWebSocket?: boolean
  enableSecurityHeaders?: boolean
  enableStaticCache?: boolean
  maxBodySizeMb?: number
}

export type K8sCiKind = 'k8s' | 'github' | 'gitlab'
export type K8sServiceType = 'ClusterIP' | 'LoadBalancer' | 'NodePort'

export interface K8sConfig {
  appName: string
  namespace: string
  image: string
  replicas: number
  port: number
  host: string
  includeIngress: boolean
  serviceType?: K8sServiceType
  includeProbes?: boolean
  healthPath?: string
  includeResources?: boolean
  cpuLimit?: string
  memoryLimit?: string
  includeHpa?: boolean
  hpaMin?: number
  hpaMax?: number
  hpaCpuTarget?: number
  includeConfigMap?: boolean
  envConfig?: string
  enableTls?: boolean
  tlsSecretName?: string
}

export type CiStack = 'node' | 'laravel' | 'python' | 'go' | 'docker'

export interface CiPipelineConfig {
  stack: CiStack
  branch?: string
  registry?: 'ghcr' | 'dockerhub'
  runLint?: boolean
  runTests?: boolean
  deployTarget?: 'none' | 'ssh' | 'webhook'
  nodeManager?: 'npm' | 'pnpm' | 'yarn'
}
