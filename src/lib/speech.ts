import type { Lang } from '../types'

const LOCALES: Record<Lang, string> = { es: 'es-ES', en: 'en-US', pt: 'pt-BR', fr: 'fr-FR' }

function synth(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
}

function voiceFor(lang: Lang): SpeechSynthesisVoice | null {
  const voices = synth()?.getVoices() ?? []
  const exact = voices.find((v) => v.lang.replace('_', '-') === LOCALES[lang])
  return exact ?? voices.find((v) => v.lang.toLowerCase().startsWith(lang)) ?? null
}

/** ¿Hay una voz del navegador para este idioma? Espera a que carguen las voces (máx. 1,5 s). */
export async function canSpeak(lang: Lang): Promise<boolean> {
  const s = synth()
  if (!s) return false
  if (s.getVoices().length === 0) {
    await new Promise<void>((resolve) => {
      const done = () => {
        s.removeEventListener('voiceschanged', done)
        resolve()
      }
      s.addEventListener('voiceschanged', done)
      setTimeout(done, 1500)
    })
  }
  return voiceFor(lang) !== null
}

export function speak(text: string, lang: Lang, slow = false): void {
  const s = synth()
  if (!s) return
  s.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = LOCALES[lang]
  const v = voiceFor(lang)
  if (v) u.voice = v
  u.rate = slow ? 0.6 : 0.9
  s.speak(u)
}
