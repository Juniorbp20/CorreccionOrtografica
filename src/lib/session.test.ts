import { describe, expect, it } from 'vitest'
import { es } from '../content/es'
import {
  ROUND_SIZE,
  START_LIVES,
  XP,
  answerExercise,
  eligibleWords,
  extraDistractor,
  makeExercise,
  missedWords,
  nextExercise,
  pickWords,
  startSession,
  type Session,
} from './session'
import { applyAnswer, newProgress, pendingMistakes } from './progress'

/** Generador pseudoaleatorio reproducible. */
function seeded(seed = 42) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32
    return s / 2 ** 32
  }
}

const word = (correct: string) => es.words.find((w) => w.correct === correct)!

describe('elección de palabras', () => {
  it('los niños solo ven niveles 1–2', () => {
    expect(eligibleWords(es, 'kid').every((w) => w.level <= 2)).toBe(true)
    expect(eligibleWords(es, 'adult').length).toBe(es.words.length)
  })

  it('elige una ronda sin repetir palabras', () => {
    const words = pickWords(es, 'adult', [], ROUND_SIZE, seeded())
    expect(words).toHaveLength(ROUND_SIZE)
    expect(new Set(words.map((w) => w.id)).size).toBe(ROUND_SIZE)
  })

  it('incluye hasta 3 palabras falladas antes', () => {
    const missed = ['es:cambio', 'es:huevo', 'es:café', 'es:árbol', 'es:luces']
    const ids = pickWords(es, 'kid', missed, ROUND_SIZE, seeded()).map((w) => w.id)
    expect(ids.filter((id) => missed.includes(id))).toHaveLength(3)
  })
})

describe('ejercicios', () => {
  it('«corrígela» muestra uno de los errores típicos', () => {
    const ex = makeExercise(word('también'), 'fix', seeded())
    expect(word('también').wrong).toContain(ex.shown)
  })

  it('«elige» tiene la correcta y 3 opciones distintas', () => {
    for (const w of es.words) {
      const ex = makeExercise(w, 'choose', seeded())
      expect(ex.options).toContain(w.correct)
      expect(new Set(ex.options).size, w.correct).toBe(ex.options!.length)
      expect(ex.options!.length, w.correct).toBe(3)
    }
  })

  it('el distractor generado no repite opciones', () => {
    const d = extraDistractor(word('café'), ['café', 'cafe'])
    expect(d).toBeTruthy()
    expect(['café', 'cafe']).not.toContain(d)
  })
})

describe('ronda', () => {
  const words = ['cambio', 'huevo', 'café'].map(word)
  const start = (): Session => startSession(words, 'adult', false, seeded())

  it('acertar suma XP y terminar da bonificación', () => {
    let s = start()
    for (let i = 0; i < 3; i++) s = nextExercise(answerExercise(s, 'correct', 'x'))
    expect(s.status).toBe('finished')
    expect(s.xp).toBe(3 * XP.correct + XP.finish + XP.perfect)
  })

  it('fallar quita una vida y repite la palabra al final una sola vez', () => {
    let s = start()
    s = nextExercise(answerExercise(s, 'wrong', 'canbio'))
    expect(s.lives).toBe(START_LIVES - 1)
    expect(s.queue).toHaveLength(4)
    expect(s.queue[3]).toMatchObject({ retry: true, type: 'fix', word: s.queue[0].word })

    s = nextExercise(answerExercise(s, 'correct', 'x'))
    s = nextExercise(answerExercise(s, 'correct', 'x'))
    s = answerExercise(s, 'wrong', 'otra vez mal') // la repetición también falla
    expect(s.queue).toHaveLength(4)
    s = nextExercise(s)
    expect(s.status).toBe('finished')
    expect(s.xp).toBe(2 * XP.correct + XP.finish)
    expect(missedWords(s).map((w) => w.correct)).toEqual([s.queue[0].word.correct])
  })

  it('acertar la repetición da menos XP', () => {
    let s = start()
    s = nextExercise(answerExercise(s, 'wrong', 'x'))
    s = nextExercise(answerExercise(s, 'correct', 'x'))
    s = nextExercise(answerExercise(s, 'correct', 'x'))
    s = nextExercise(answerExercise(s, 'correct', 'x'))
    expect(s.xp).toBe(2 * XP.correct + XP.retry + XP.finish)
  })

  it('sin vidas la ronda termina', () => {
    const many = es.words.slice(0, 8)
    let s = startSession(many, 'adult', false, seeded())
    for (let i = 0; i < START_LIVES; i++) s = nextExercise(answerExercise(s, 'wrong', 'x'))
    expect(s.status).toBe('out-of-lives')
  })
})

describe('progreso por respuesta', () => {
  const now = new Date('2026-12-04T12:00:00')

  it('cuenta para la meta diaria y suma XP', () => {
    let p = newProgress()
    for (let i = 0; i < 10; i++) p = applyAnswer(p, { wordId: 'es:cambio', correct: true, xp: 10 }, now)
    expect(p.xp).toBe(100)
    expect(p.wordsCorrected).toBe(10)
    expect(p.streak.current).toBe(1)
  })

  it('guarda las palabras falladas hasta acertarlas 3 veces seguidas', () => {
    let p = applyAnswer(newProgress(), { wordId: 'es:huevo', correct: false, xp: 0 }, now)
    expect(pendingMistakes(p)).toEqual(['es:huevo'])
    for (let i = 0; i < 2; i++) p = applyAnswer(p, { wordId: 'es:huevo', correct: true, xp: 10 }, now)
    expect(pendingMistakes(p)).toEqual(['es:huevo'])
    p = applyAnswer(p, { wordId: 'es:huevo', correct: true, xp: 10 }, now)
    expect(pendingMistakes(p)).toEqual([])
    expect(p.mistakes['es:huevo'].misses).toBe(1)
  })
})
