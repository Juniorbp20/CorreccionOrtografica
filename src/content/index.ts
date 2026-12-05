import type { Lang } from '../types'
import type { LangContent } from './types'
import { es } from './es'

/** Contenido disponible. En la fase 3 se añaden en, pt y fr. */
export const CONTENT: Partial<Record<Lang, LangContent>> = { es }

export function getContent(lang: Lang): LangContent | null {
  return CONTENT[lang] ?? null
}

export type { LangContent, Rule, Word } from './types'
