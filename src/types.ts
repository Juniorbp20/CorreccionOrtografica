export const LANGS = ['es', 'en', 'pt', 'fr'] as const
export type Lang = (typeof LANGS)[number]

export type AgeGroup = 'kid' | 'adult'

export interface Streak {
  current: number
  best: number
  /** Último día (YYYY-MM-DD, hora local) en que se cumplió la meta diaria. */
  lastDay: string | null
  /** Protectores disponibles (se recarga 1 por semana). */
  freezes: number
  /** Semana ISO (YYYY-Www) en la que se recargó el último protector. */
  freezeWeek: string | null
}

export interface Progress {
  xp: number
  /** Ejercicios hechos hoy y día al que corresponden. */
  today: { day: string | null; count: number }
  dailyGoal: number
  streak: Streak
  wordsCorrected: number
  achievements: string[]
  /** Palabras falladas (para el Repaso), por id de palabra. */
  mistakes: Record<string, MistakeStat>
}

export interface MistakeStat {
  misses: number
  lastMissed: string
  /** Aciertos seguidos desde el último fallo. */
  rightInARow: number
}

export interface Profile {
  id: string
  name: string
  avatar: string
  ageGroup: AgeGroup
  lang: Lang
  createdAt: string
  progress: Progress
}
