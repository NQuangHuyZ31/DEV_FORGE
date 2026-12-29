import React, { Suspense, lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { RequireAuth } from '@/core/components/auth/RequireAuth'
import { NotFoundPage } from '@/core/components/common/NotFoundPage'
import type { ToolRenderContext, ToolRouteModule } from '@/core/types/tools'

const LazyHomeLauncherPage = lazy(() =>
  import('@/core/components/home/HomeLauncherPage').then((m) => ({ default: m.HomeLauncherPage })),
)
const LazyAdminConsolePage = lazy(() =>
  import('@/core/components/admin/AdminConsolePage').then((m) => ({ default: m.AdminConsolePage })),
)
import { jsonFormatterRoute } from './json-formatter/route'
import { base64Route } from './base64/route'
import { uuidRoute } from './uuid/route'
import { timestampRoute } from './timestamp/route'
import { urlEncoderRoute } from './url-encoder/route'
import { regexTesterRoute } from './regex-tester/route'
import { apiClientRoute } from './api-client/route'
import { dockerInfraRoute } from './docker-infra/route'
import { devopsCliRoute } from './devops-cli/route'
import { integrationsRoute } from './integrations/route'
import { cloudStorageRoute } from './cloud-storage/route'
import { deployHubRoute } from './deploy-hub/route'
import { opsHubRoute } from './ops-hub/route'
import { webhookStudioRoute } from './webhook-studio/route'
import { aiHubRoute } from './ai-hub/route'
import { notesRoute } from './notes/route'
import { imageStudioRoute } from './image-studio/route'
import { videoStudioRoute } from './video-studio/route'
import { databaseRoute } from './database/route'

export const DEFAULT_TOOL_PATH = jsonFormatterRoute.metadata.path

export const toolRouteModules: ToolRouteModule[] = [
  jsonFormatterRoute,
  base64Route,
  uuidRoute,
  timestampRoute,
  urlEncoderRoute,
  regexTesterRoute,
  notesRoute,
  imageStudioRoute,
  videoStudioRoute,
  databaseRoute,
  apiClientRoute,
  webhookStudioRoute,
  dockerInfraRoute,
  devopsCliRoute,
  integrationsRoute,
  cloudStorageRoute,
  deployHubRoute,
  opsHubRoute,
  aiHubRoute,
]

export function buildToolRoutes(context: ToolRenderContext): RouteObject[] {
  const homeElement = React.createElement(
    Suspense,
    { fallback: null },
    React.createElement(LazyHomeLauncherPage, {
      tools: toolRouteModules.map((module) => module.metadata),
      onSelectTool: context.onSelectTool,
    }),
  )

  return [
    {
      path: '/',
      element: homeElement,
    },
    {
      path: '/admin',
      element: React.createElement(
        Suspense,
        { fallback: null },
        React.createElement(LazyAdminConsolePage),
      ),
    },
    ...toolRouteModules.flatMap((module) => {
      const rendered = module.render(context)
      const element = module.metadata.requiresAuth
        ? React.createElement(RequireAuth, null, rendered)
        : rendered
      if (!module.metadata.children?.length) {
        return [{ path: module.metadata.path, element }]
      }
      return [
        { path: module.metadata.path, element },
        { path: `${module.metadata.path}/*`, element },
      ]
    }),
    {
      path: '*',
      element: React.createElement(NotFoundPage),
    },
  ]
}
