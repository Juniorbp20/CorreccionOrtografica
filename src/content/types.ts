import type { Lang } from '../types'

export interface Rule {
  id: string
  title: string
  /** Explicación corta y sencilla para perfiles de niño. */
  kid: string
  /** Explicación completa para adultos, con excepciones. */
  adult: string
  /** Truco para recordarla. */
  tip: string
  examples: string[]
}

/**
 * Palabra en formato compacto dentro de su regla principal:
 * [forma correcta, errores típicos, nivel 1–3, reglas adicionales]
 * Nivel 1–2: apto para niños. Nivel 3: solo adultos.
 */
export type WordTuple = [correct: string, wrong: string[], level: 1 | 2 | 3, extraRules?: string[]]

export interface RuleGroup extends Rule {
  words: WordTuple[]
}

export interface Word {
  id: string
  correct: string
  wrong: string[]
  level: 1 | 2 | 3
  /** La primera es la regla principal. */
  rules: string[]
}

export interface LangContent {
  lang: Lang
  rules: Record<string, Rule>
  words: Word[]
}

export function buildContent(lang: Lang, groups: RuleGroup[]): LangContent {
  const rules: Record<string, Rule> = {}
  const words: Word[] = []
  for (const { words: tuples, ...rule } of groups) {
    rules[rule.id] = rule
    for (const [correct, wrong, level, extra = []] of tuples) {
      words.push({ id: `${lang}:${correct}`, correct, wrong, level, rules: [rule.id, ...extra] })
    }
  }
  return { lang, rules, words }
}
