import type { AgeGroup } from '../types'
import type { LangContent, Word } from '../content'
import type { Verdict } from './check'

export const ROUND_SIZE = 10
export const START_LIVES = 5
export const XP = { correct: 10, retry: 5, finish: 20, perfect: 10 } as const

export type ExerciseType = 'fix' | 'choose' | 'listen'

export interface Exercise {
  word: Word
  type: ExerciseType
  /** Palabra mal escrita que se muestra (tipo 'fix'). */
  shown?: string
  /** Opciones (tipo 'choose'), ya barajadas. */
  options?: string[]
  /** Segunda oportunidad tras fallar en esta ronda. */
  retry: boolean
}

export interface AnswerRecord {
  wordId: string
  correct: boolean
  retry: boolean
  answer: string
}

export interface Session {
  queue: Exercise[]
  index: number
  lives: number
  xp: number
  answers: AnswerRecord[]
  status: 'playing' | 'finished' | 'out-of-lives'
}

export type Rng = () => number

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const pick = <T>(items: readonly T[], rng: Rng): T => items[Math.floor(rng() * items.length)]

/** Palabras aptas para el perfil: niños solo niveles 1–2. */
export function eligibleWords(content: LangContent, ageGroup: AgeGroup): Word[] {
  return content.words.filter((w) => ageGroup === 'adult' || w.level <= 2)
}

/**
 * Elige las palabras de la ronda, sin repetir. Hasta 3 salen de las que el
 * usuario ha fallado antes (si las hay); el resto, al azar.
 */
export function pickWords(
  content: LangContent,
  ageGroup: AgeGroup,
  missedIds: readonly string[] = [],
  n = ROUND_SIZE,
  rng: Rng = Math.random,
): Word[] {
  const pool = eligibleWords(content, ageGroup)
  const missed = new Set(missedIds)
  const fromMissed = shuffle(
    pool.filter((w) => missed.has(w.id)),
    rng,
  ).slice(0, 3)
  const chosen = new Set(fromMissed.map((w) => w.id))
  const rest = shuffle(
    pool.filter((w) => !chosen.has(w.id)),
    rng,
  ).slice(0, n - fromMissed.length)
  return shuffle([...fromMissed, ...rest], rng)
}

const SWAPS: [RegExp, string][] = [
  [/b/, 'v'],
  [/v/, 'b'],
  [/mb/, 'nb'],
  [/mp/, 'np'],
  [/ll/, 'y'],
  [/c([ei])/, 's$1'],
  [/z/, 's'],
  [/^h/, ''],
  [/g([ei])/, 'j$1'],
  [/rr/, 'r'],
  [/mp/, 'mb'],
  [/s/, 'z'],
  [/c([aou])/, 'k$1'],
  [/qu/, 'k'],
  [/y/, 'll'],
  [/j/, 'g'],
]

const ACCENTED: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' }

/** Variantes con una tilde puesta donde no va (siempre hay alguna). */
function wrongAccents(base: string): string[] {
  const out: string[] = []
  ;[...base].forEach((ch, i) => {
    if (ACCENTED[ch]) out.push(base.slice(0, i) + ACCENTED[ch] + base.slice(i + 1))
  })
  return out
}

/** Genera un error verosímil más para completar las opciones. */
export function extraDistractor(word: Word, taken: readonly string[]): string | null {
  const stripped = word.correct.normalize('NFD').replace(/[́̈]/g, '').normalize('NFC')
  const candidates = [
    stripped,
    ...SWAPS.map(([re, to]) => word.correct.replace(re, to)),
    ...wrongAccents(stripped),
  ]
  return candidates.find((c) => c !== word.correct && !taken.includes(c)) ?? null
}

export function makeExercise(word: Word, type: ExerciseType, rng: Rng = Math.random, retry = false): Exercise {
  if (type === 'fix') return { word, type, shown: pick(word.wrong, rng), retry }
  if (type === 'choose') {
    const opts = [word.correct, ...shuffle(word.wrong, rng).slice(0, 2)]
    if (opts.length < 3) {
      const extra = extraDistractor(word, opts)
      if (extra) opts.push(extra)
    }
    return { word, type, options: shuffle(opts, rng), retry }
  }
  return { word, type, retry }
}

/** Mezcla de tipos: los niños ven más «elige la correcta». */
export function pickType(ageGroup: AgeGroup, canListen: boolean, rng: Rng = Math.random): ExerciseType {
  const r = rng()
  const [fix, choose] = ageGroup === 'kid' ? [0.45, 0.4] : [0.6, 0.25]
  if (r < fix) return 'fix'
  if (r < fix + choose || !canListen) return 'choose'
  return 'listen'
}

export function startSession(words: Word[], ageGroup: AgeGroup, canListen: boolean, rng: Rng = Math.random): Session {
  return {
    queue: words.map((w) => makeExercise(w, pickType(ageGroup, canListen, rng), rng)),
    index: 0,
    lives: START_LIVES,
    xp: 0,
    answers: [],
    status: 'playing',
  }
}

/**
 * Aplica una respuesta. Si falla, pierde una vida y la palabra vuelve al final
 * de la ronda una vez más (siempre como «corrígela»).
 */
export function answerExercise(s: Session, verdict: Verdict, answer: string, rng: Rng = Math.random): Session {
  const ex = s.queue[s.index]
  const correct = verdict === 'correct'
  const queue = [...s.queue]
  let lives = s.lives
  let xp = s.xp
  if (correct) {
    xp += ex.retry ? XP.retry : XP.correct
  } else {
    lives--
    if (!ex.retry) queue.push(makeExercise(ex.word, 'fix', rng, true))
  }
  return {
    ...s,
    queue,
    lives,
    xp,
    answers: [...s.answers, { wordId: ex.word.id, correct, retry: ex.retry, answer }],
  }
}

/** Pasa al siguiente ejercicio (tras ver la corrección) o termina la ronda. */
export function nextExercise(s: Session): Session {
  if (s.lives <= 0) return { ...s, status: 'out-of-lives' }
  const index = s.index + 1
  if (index < s.queue.length) return { ...s, index }
  const perfect = s.answers.every((a) => a.correct)
  return { ...s, index, status: 'finished', xp: s.xp + XP.finish + (perfect ? XP.perfect : 0) }
}

/** Palabras falladas en la ronda (sin repetir), en orden. */
export function missedWords(s: Session): Word[] {
  const seen = new Set<string>()
  const out: Word[] = []
  for (const a of s.answers) {
    if (!a.correct && !seen.has(a.wordId)) {
      seen.add(a.wordId)
      const ex = s.queue.find((e) => e.word.id === a.wordId)
      if (ex) out.push(ex.word)
    }
  }
  return out
}
