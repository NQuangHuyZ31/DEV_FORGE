/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'fs'
import path from 'path'
import axios from 'axios'

const pkg = JSON.parse(readFileSync(path.resolve(import.meta.dirname, './package.json'), 'utf-8')) as {
  version: string
}
const appDisplayVersion = `v${pkg.version.split('.').slice(0, 2).join('.')}`

function devCorsProxyPlugin(): Plugin {
  return {
    name: 'devforge-cors-proxy',
    configureServer(server) {
      server.middlewares.use('/api/proxy', async (req, res) => {
        if (req.method === 'OPTIONS') {
          res.setHeader('Access-Control-Allow-Origin', '*')
          res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS')
          res.setHeader('Access-Control-Allow-Headers', '*')
          res.statusCode = 204
          res.end()
          return
        }

        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }

        let body = ''
        req.on('data', (chunk) => {
          body += chunk
        })

        req.on('end', async () => {
          try {
            const { url, method, headers, data, timeoutMs } = JSON.parse(body || '{}')

            if (!url) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'URL is required for proxy' }))
              return
            }

            let parsedUrl: URL
            try {
              parsedUrl = new URL(url)
            } catch {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Invalid target URL' }))
              return
            }

            if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Only http and https protocols are allowed' }))
              return
            }

            const sanitizedHeaders = { ...headers }
            delete sanitizedHeaders['host']
            delete sanitizedHeaders['origin']
            delete sanitizedHeaders['referer']

            const startTime = performance.now()
            const targetRes = await axios.request({
              url,
              method: method || 'GET',
              headers: sanitizedHeaders,
              data: data || undefined,
              timeout: timeoutMs || 30000,
              validateStatus: () => true,
              responseType: 'text',
              transformResponse: [(d) => d],
            })
            const durationMs = Math.round(performance.now() - startTime)

            res.setHeader('Content-Type', 'application/json')
            res.setHeader('Access-Control-Allow-Origin', '*')
            res.statusCode = 200
            res.end(
              JSON.stringify({
                status: targetRes.status,
                statusText: targetRes.statusText,
                headers: targetRes.headers,
                data: targetRes.data,
                durationMs,
              })
            )
          } catch (err: unknown) {
            const errorObj = err as { message?: string; code?: string }
            res.setHeader('Content-Type', 'application/json')
            res.setHeader('Access-Control-Allow-Origin', '*')
            res.statusCode = 200
            res.end(
              JSON.stringify({
                proxyError: true,
                message: errorObj?.message || 'Remote request failed',
                code: errorObj?.code || 'PROXY_ERROR',
              })
            )
          }
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appDisplayVersion),
  },
  plugins: [react(), tailwindcss(), devCorsProxyPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  optimizeDeps: {
    exclude: ['axios'],
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /[\\/]node_modules[\\/](react|react-dom|react-router-dom|scheduler)[\\/]/,
              priority: 40,
            },
            {
              name: 'vendor-antd-icons',
              test: /[\\/]node_modules[\\/]@ant-design[\\/]icons[\\/]/,
              priority: 38,
            },
            {
              name: 'vendor-rc',
              test: /[\\/]node_modules[\\/](@rc-component|rc-[a-z-]+)[\\/]/,
              priority: 36,
            },
            {
              name: 'vendor-antd',
              test: /[\\/]node_modules[\\/](antd|@ant-design)[\\/]/,
              priority: 34,
            },
            {
              name: 'vendor-state',
              test: /[\\/]node_modules[\\/](@reduxjs|react-redux|redux|immer|i18next|react-i18next|axios)[\\/]/,
              priority: 30,
            },
            {
              name: 'vendor-codemirror',
              test: /[\\/]node_modules[\\/](@codemirror[\\/](state|view|language|commands|lint|search|autocomplete)|@uiw[\\/]react-codemirror|@lezer[\\/](common|highlight|lr))[\\/]/,
              priority: 25,
            },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'node',
    setupFiles: './src/test/setup.ts',
    fileParallelism: false,
  },
})
