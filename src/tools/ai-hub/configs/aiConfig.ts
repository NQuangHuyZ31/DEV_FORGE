export interface AiPromptPreset {
  key: string
  labelKey: string
  systemPrompt: string
  prompt: string
}

export const AI_PROMPT_PRESETS: AiPromptPreset[] = [
  {
    key: 'sql',
    labelKey: 'aiHub.presetSql',
    systemPrompt: 'You are a senior PostgreSQL/MySQL engineer. Output concise, safe read-only SQL.',
    prompt: 'Write a SQL query to find the top 10 users with the most orders in the last 30 days.',
  },
  {
    key: 'regex',
    labelKey: 'aiHub.presetRegex',
    systemPrompt: 'You are a regex expert. Provide the regex pattern, flags, and 3 quick test examples.',
    prompt: 'Create a regex matching Vietnamese phone numbers (10 digits starting with 03, 05, 07, 08, or 09).',
  },
  {
    key: 'debug',
    labelKey: 'aiHub.presetDebug',
    systemPrompt: 'You are a staff software engineer. Identify the root cause and provide the exact fix concisely.',
    prompt: 'Explain why "TypeError: Failed to fetch dynamically imported module" happens on a Vite SPA after deploy and how to prevent it.',
  },
]
