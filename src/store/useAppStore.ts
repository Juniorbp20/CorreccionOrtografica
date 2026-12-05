import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { LANGS, type AgeGroup, type Lang, type Profile } from '../types'
import { applyAnswer, newProgress } from '../lib/progress'

export const STORAGE_KEY = 'ortografia'
export const STORAGE_VERSION = 2

export interface SavedData {
  /** Idioma elegido en el primer arranque (para pantallas sin perfil). */
  lang: Lang | null
  profiles: Profile[]
  activeProfileId: string | null
}

interface AppState extends SavedData {
  setLang: (lang: Lang) => void
  createProfile: (p: { name: string; avatar: string; ageGroup: AgeGroup }) => Profile
  selectProfile: (id: string | null) => void
  updateProfile: (id: string, patch: Partial<Omit<Profile, 'id'>>) => void
  deleteProfile: (id: string) => void
  replaceAll: (data: SavedData) => void
  recordAnswer: (id: string, a: { wordId: string; correct: boolean; xp: number }) => void
  addXp: (id: string, xp: number) => void
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      lang: null,
      profiles: [],
      activeProfileId: null,

      setLang: (lang) =>
        set((s) => ({
          lang,
          // Cambiar el idioma también cambia el del perfil activo.
          profiles: s.profiles.map((p) => (p.id === s.activeProfileId ? { ...p, lang } : p)),
        })),

      createProfile: ({ name, avatar, ageGroup }) => {
        const profile: Profile = {
          id: newId(),
          name: name.trim(),
          avatar,
          ageGroup,
          lang: get().lang ?? 'es',
          createdAt: new Date().toISOString(),
          progress: newProgress(),
        }
        set((s) => ({ profiles: [...s.profiles, profile], activeProfileId: profile.id }))
        return profile
      },

      selectProfile: (id) =>
        set((s) => {
          const p = s.profiles.find((x) => x.id === id)
          return { activeProfileId: p ? p.id : null, lang: p ? p.lang : s.lang }
        }),

      updateProfile: (id, patch) =>
        set((s) => ({ profiles: s.profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),

      deleteProfile: (id) =>
        set((s) => ({
          profiles: s.profiles.filter((p) => p.id !== id),
          activeProfileId: s.activeProfileId === id ? null : s.activeProfileId,
        })),

      replaceAll: (data) => set({ ...data }),

      recordAnswer: (id, a) =>
        set((s) => ({
          profiles: s.profiles.map((p) => (p.id === id ? { ...p, progress: applyAnswer(p.progress, a) } : p)),
        })),

      addXp: (id, xp) =>
        set((s) => ({
          profiles: s.profiles.map((p) =>
            p.id === id ? { ...p, progress: { ...p.progress, xp: p.progress.xp + xp } } : p,
          ),
        })),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      partialize: ({ lang, profiles, activeProfileId }) => ({ lang, profiles, activeProfileId }),
      // v1 → v2: el progreso gana `mistakes`. Se completan los campos que falten.
      migrate: (persisted) => {
        const d = persisted as SavedData
        return { ...d, profiles: (d.profiles ?? []).map(withDefaults) }
      },
    },
  ),
)

export function useActiveProfile(): Profile | null {
  return useAppStore((s) => s.profiles.find((p) => p.id === s.activeProfileId) ?? null)
}

// ---------- Copia de seguridad ----------

export interface Backup {
  app: 'ortografia'
  version: number
  exportedAt: string
  data: SavedData
}

export function makeBackup(s: SavedData): Backup {
  return {
    app: 'ortografia',
    version: STORAGE_VERSION,
    exportedAt: new Date().toISOString(),
    data: { lang: s.lang, profiles: s.profiles, activeProfileId: s.activeProfileId },
  }
}

function withDefaults(p: Profile): Profile {
  return { ...p, progress: { ...newProgress(), ...p.progress } }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

/** Valida un archivo de copia. Devuelve los datos o lanza un Error con código. */
export function parseBackup(text: string): SavedData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('invalid')
  }
  if (!isObj(raw) || raw.app !== 'ortografia' || !isObj(raw.data)) throw new Error('invalid')
  if (typeof raw.version !== 'number' || raw.version > STORAGE_VERSION) throw new Error('newer')
  const d = raw.data
  const lang = LANGS.includes(d.lang as Lang) ? (d.lang as Lang) : null
  if (!Array.isArray(d.profiles)) throw new Error('invalid')
  const profiles = d.profiles.filter(
    (p): p is Profile =>
      isObj(p) &&
      typeof p.id === 'string' &&
      typeof p.name === 'string' &&
      (p.ageGroup === 'kid' || p.ageGroup === 'adult') &&
      LANGS.includes(p.lang as Lang) &&
      isObj(p.progress),
  )
  // Completa campos que falten con los valores por defecto.
  const fixed = profiles.map(withDefaults)
  const active = fixed.some((p) => p.id === d.activeProfileId) ? (d.activeProfileId as string) : null
  return { lang, profiles: fixed, activeProfileId: active }
}
