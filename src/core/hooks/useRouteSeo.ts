import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { ToolMetadata } from '@/core/types/tools'

const SITE_ORIGIN = 'https://dev-forge-pied.vercel.app'
const DEFAULT_TITLE = 'DevForge — Developer Utilities & API Cockpit'
const DEFAULT_DESCRIPTION =
  'Ultra-fast, privacy-first developer utilities & in-browser REST API client cockpit.'

interface RouteSeoOptions {
  pathname: string
  tool?: ToolMetadata
  title?: string
  description?: string
  noIndex?: boolean
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

export function useRouteSeo({ pathname, tool, title, description, noIndex = false }: RouteSeoOptions): void {
  const { t, i18n } = useTranslation()

  const resolvedTitle = title
    ?? (tool
      ? t(`seo.${tool.id}.title`, { defaultValue: `${tool.name} — DevForge` })
      : DEFAULT_TITLE)

  const resolvedDesc = description
    ?? (tool
      ? t(`seo.${tool.id}.description`, { defaultValue: tool.description })
      : DEFAULT_DESCRIPTION)

  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')
  const canonicalUrl = `${SITE_ORIGIN}${cleanPath}`
  const lang = i18n.language?.startsWith('vi') ? 'vi' : 'en'

  useEffect(() => {
    document.title = resolvedTitle
    document.documentElement.lang = lang

    upsertMeta('name', 'description', resolvedDesc)
    upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow')
    upsertMeta('property', 'og:title', resolvedTitle)
    upsertMeta('property', 'og:description', resolvedDesc)
    upsertMeta('property', 'og:url', canonicalUrl)
    upsertMeta('name', 'twitter:title', resolvedTitle)
    upsertMeta('name', 'twitter:description', resolvedDesc)
    upsertCanonical(canonicalUrl)
  }, [canonicalUrl, lang, noIndex, resolvedDesc, resolvedTitle])
}
