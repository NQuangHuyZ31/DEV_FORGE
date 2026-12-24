import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderAiHub = createLazyRenderer(() =>
  import('./AiHubTool').then((m) => m.AiHubTool),
)

export const aiHubRoute: ToolRouteModule = {
  metadata: {
    id: 'ai-hub',
    path: '/ai-hub',
    code: 'I-05',
    name: 'AI Hub & Settings',
    shortName: 'AI Hub',
    description: 'Connect and manage multiple AI providers (Gemini, OpenAI, Claude, Groq, OpenRouter, Custom) with encrypted BYOK keys and test prompts.',
    category: 'integrations',
    icon: 'RobotOutlined',
    tags: ['ai', 'gemini', 'openai', 'claude', 'groq', 'openrouter', 'llm', 'settings', 'byok'],
    badge: 'New',
    requiresAuth: true,
    children: [
      { key: 'playground', path: '/ai-hub', label: 'AI Assistant' },
      { key: 'settings', path: '/ai-hub/settings', label: 'AI Settings' },
    ],
  },
  render: () => renderAiHub(),
}
