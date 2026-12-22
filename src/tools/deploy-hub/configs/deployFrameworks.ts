export interface DeployFrameworkPreset {
  value: string
  label: string
  buildCommand: string
  outputDirectory: string
}

export const DEPLOY_FRAMEWORK_PRESETS: DeployFrameworkPreset[] = [
  { value: 'vite', label: 'Vite (React / Vue)', buildCommand: 'npm run build', outputDirectory: 'dist' },
  { value: 'nextjs', label: 'Next.js', buildCommand: 'next build', outputDirectory: '.next' },
  { value: 'create-react-app', label: 'Create React App', buildCommand: 'npm run build', outputDirectory: 'build' },
  { value: 'vue', label: 'Vue CLI', buildCommand: 'npm run build', outputDirectory: 'dist' },
  { value: 'nuxtjs', label: 'Nuxt.js', buildCommand: 'npm run build', outputDirectory: '.output' },
  { value: 'astro', label: 'Astro', buildCommand: 'npm run build', outputDirectory: 'dist' },
  { value: '', label: 'Other / Static HTML', buildCommand: '', outputDirectory: '' },
]

export function slugifyProjectName(repoName: string): string {
  return repoName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100) || 'my-app'
}
