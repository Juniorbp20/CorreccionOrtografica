import type { Progress, Streak } from '../types'
import { dayKey, daysBetween, isoWeek } from './dates'

export const DEFAULT_DAILY_GOAL = 10

export function newProgress(): Progress {
  return {
    xp: 0,
    today: { day: null, count: 0 },
    dailyGoal: DEFAULT_DAILY_GOAL,
    streak: { current: 0, best: 0, lastDay: null, freezes: 1, freezeWeek: null },
    wordsCorrected: 0,
    achievements: [],
    mistakes: {},
  }
}

/** Recarga el protector semanal (máximo 1 guardado). */
function refillFreeze(s: Streak, now: Date): Streak {
  const week = isoWeek(now)
  if (s.freezeWeek === week) return s
  return { ...s, freezes: Math.max(s.freezes, 1), freezeWeek: week }
}

/**
 * Racha tal como debe mostrarse hoy: si se saltó más de un día y no hay
 * protectores suficientes, la racha visible es 0. No modifica nada guardado.
 */
export function visibleStreak(s: Streak, now: Date = new Date()): number {
  if (!s.lastDay) return 0
  const gap = daysBetween(s.lastDay, dayKey(now))
  if (gap <= 1) return s.current
  const missed = gap - 1
  const freezes = refillFreeze(s, now).freezes
  return missed <= freezes ? s.current : 0
}

/**
 * Registra ejercicios hechos. Cuando se alcanza la meta diaria por primera vez
 * en el día, la racha avanza (usando protectores si se saltaron días).
 */
export function recordExercises(p: Progress, n: number, now: Date = new Date()): Progress {
  const today = dayKey(now)
  const count = (p.today.day === today ? p.today.count : 0) + n
  let streak = refillFreeze(p.streak, now)

  const reachedNow = count >= p.dailyGoal && streak.lastDay !== today
  if (reachedNow) {
    const gap = streak.lastDay ? daysBetween(streak.lastDay, today) : Infinity
    let current: number
    let freezes = streak.freezes
    if (gap === 1) {
      current = streak.current + 1
    } else if (gap !== Infinity && gap - 1 <= freezes) {
      freezes -= gap - 1
      current = streak.current + 1
    } else {
      current = 1
    }
    streak = { ...streak, current, freezes, best: Math.max(streak.best, current), lastDay: today }
  }

  return { ...p, today: { day: today, count }, streak }
}

/** Nivel a partir de XP: cada nivel cuesta 100 XP más que el anterior. */
export function levelFromXp(xp: number): { level: number; into: number; needed: number } {
  let level = 1
  let needed = 100
  let rest = xp
  while (rest >= needed) {
    rest -= needed
    level++
    needed += 100
  }
  return { level, into: rest, needed }
}

/** Protectores disponibles hoy, contando la recarga semanal pendiente. */
export function availableFreezes(s: Streak, now: Date = new Date()): number {
  return refillFreeze(s, now).freezes
}

/**
 * Registra una respuesta: cuenta para la meta diaria (y la racha), suma XP y
 * actualiza la lista de palabras falladas.
 */
export function applyAnswer(
  p: Progress,
  a: { wordId: string; correct: boolean; xp: number },
  now: Date = new Date(),
): Progress {
  const next = recordExercises(p, 1, now)
  const mistakes = { ...next.mistakes }
  const prev = mistakes[a.wordId]
  if (!a.correct) {
    mistakes[a.wordId] = { misses: (prev?.misses ?? 0) + 1, lastMissed: dayKey(now), rightInARow: 0 }
  } else if (prev) {
    mistakes[a.wordId] = { ...prev, rightInARow: prev.rightInARow + 1 }
  }
  return {
    ...next,
    xp: next.xp + a.xp,
    wordsCorrected: next.wordsCorrected + (a.correct ? 1 : 0),
    mistakes,
  }
}

/** Ids de palabras falladas que aún no se dominan (menos de 3 aciertos seguidos). */
export function pendingMistakes(p: Progress): string[] {
  return Object.entries(p.mistakes)
    .filter(([, m]) => m.rightInARow < 3)
    .map(([id]) => id)
}
