import type { ToolMetadata } from '@/types/tools'
import { toolRouteModules } from './routes'

export const toolsRegistry: ToolMetadata[] = toolRouteModules.map((module) => module.metadata)
