import React from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { AuthCallbackPage } from '@/core/components/auth/AuthCallbackPage'
import { AuthPage } from '@/core/components/auth/AuthPage'
import type { ToolRenderContext, ToolRouteModule } from '@/core/types/tools'
import { jsonFormatterRoute } from './json-formatter/route'
import { base64Route } from './base64/route'
import { uuidRoute } from './uuid/route'
import { timestampRoute } from './timestamp/route'
import { urlEncoderRoute } from './url-encoder/route'
import { regexTesterRoute } from './regex-tester/route'
import { apiClientRoute } from './api-client/route'
import { apiExplorerRoute } from './api-explorer/route'

export const DEFAULT_TOOL_PATH = jsonFormatterRoute.metadata.path

export const toolRouteModules: ToolRouteModule[] = [
  jsonFormatterRoute,
  base64Route,
  uuidRoute,
  timestampRoute,
  urlEncoderRoute,
  regexTesterRoute,
  apiClientRoute,
  apiExplorerRoute,
]

export function buildToolRoutes(context: ToolRenderContext): RouteObject[] {
  const defaultRedirect = React.createElement(Navigate, {
    to: DEFAULT_TOOL_PATH,
    replace: true,
  })

  return [
    {
      path: '/',
      element: defaultRedirect,
    },
    {
      path: '/login',
      element: React.createElement(AuthPage),
    },
    {
      path: '/auth/callback',
      element: React.createElement(AuthCallbackPage),
    },
    ...toolRouteModules.flatMap((module) => {
      const element = module.render(context)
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
      element: defaultRedirect,
    },
  ]
}
