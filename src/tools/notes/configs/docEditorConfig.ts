import type { TFunction } from 'i18next'
import type { AiAssistPreset } from '@/core/components/ai/AiAssistButton'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import TipTapImage from '@tiptap/extension-image'
import { TableKit } from '@tiptap/extension-table'
import { TextStyle } from '@tiptap/extension-text-style'
import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'

export const DOC_EDITOR_CLASS =
  'prose dark:prose-invert max-w-none min-h-[380px] p-4 outline-none focus:outline-none text-sm leading-relaxed ' +
  '[&_h1]:text-2xl [&_h1]:font-bold [&_h1]:my-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:my-2.5 ' +
  '[&_h3]:text-lg [&_h3]:font-semibold [&_h3]:my-2 [&_p]:my-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 ' +
  '[&_img]:max-w-full [&_img]:h-auto [&_img]:rounded [&_img]:my-2 ' +
  '[&_blockquote]:border-l-4 [&_blockquote]:border-blue-500/40 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:opacity-85 ' +
  '[&_mark]:px-0.5 [&_mark]:rounded-sm ' +
  '[&_pre]:rounded [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:overflow-x-auto ' +
  '[&_table]:border-collapse [&_table]:w-full [&_td]:border [&_td]:border-black/15 [&_td]:dark:border-white/15 [&_td]:p-1.5 ' +
  '[&_th]:border [&_th]:border-black/15 [&_th]:dark:border-white/15 [&_th]:p-1.5 [&_th]:font-semibold'

export function createDocEditorExtensions() {
  return [
    StarterKit,
    TextAlign.configure({ types: ['heading', 'paragraph'], alignments: ['left', 'center', 'right', 'justify'] }),
    TipTapImage.configure({ allowBase64: true }),
    TableKit,
    TextStyle,
    Color,
    Highlight.configure({ multicolor: true }),
  ]
}

export function getNotesAiPresets(t: TFunction, includeExpand = false): AiAssistPreset[] {
  const base: AiAssistPreset[] = [
    { key: 'sum', label: t('aiAssist.notesPresetSummarize'), prompt: 'Summarize this note into key bullet points.' },
    { key: 'polish', label: t('aiAssist.notesPresetPolish'), prompt: 'Fix spelling/grammar and improve clarity while keeping the same language.' },
    { key: 'trans', label: t('aiAssist.notesPresetTranslate'), prompt: 'Translate this note between English and Vietnamese.' },
  ]
  if (includeExpand) {
    base.push({ key: 'expand', label: t('aiAssist.notesPresetExpand'), prompt: 'Expand these notes into a structured draft.' })
  }
  return base
}
