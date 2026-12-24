import DOMPurify from 'dompurify'
import { marked } from 'marked'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  model?: string
  provider?: string
  latencyMs?: number
  fallbackUsed?: boolean
  isError?: boolean
}

const MAX_STORED_MESSAGES = 30
const MAX_PROMPT_CHARS = 15000
const MAX_CONTEXT_TURNS = 6

function storageKeyForUser(userId: number): string {
  return `devforge:ai-chat:${userId}`
}

export function loadSessionMessages(userId: number): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(storageKeyForUser(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : []
  } catch {
    return []
  }
}

export function saveSessionMessages(userId: number, messages: ChatMessage[]): void {
  try {
    sessionStorage.setItem(storageKeyForUser(userId), JSON.stringify(messages.slice(-MAX_STORED_MESSAGES)))
  } catch {
    // Ignore sessionStorage quota/security errors
  }
}

export function clearSessionMessages(userId: number): void {
  try {
    sessionStorage.removeItem(storageKeyForUser(userId))
  } catch {
    // Ignore sessionStorage errors
  }
}

export function buildConversationPrompt(history: ChatMessage[], latestUserText: string): string {
  const recent = history.filter((m) => !m.isError).slice(-MAX_CONTEXT_TURNS)
  if (recent.length === 0) {
    return latestUserText.slice(0, MAX_PROMPT_CHARS)
  }

  const lines: string[] = []
  let total = latestUserText.length + 32
  for (let i = recent.length - 1; i >= 0; i--) {
    const msg = recent[i]
    const entry = `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
    if (total + entry.length + 2 > MAX_PROMPT_CHARS) break
    lines.unshift(entry)
    total += entry.length + 2
  }

  return lines.length === 0
    ? latestUserText.slice(0, MAX_PROMPT_CHARS)
    : `${lines.join('\n\n')}\n\nUser: ${latestUserText}`
}

export function renderSafeMarkdown(markdownText: string): string {
  const html = marked.parse(markdownText, { async: false, breaks: true, gfm: true }) as string
  return DOMPurify.sanitize(html)
}
