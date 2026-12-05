import { LANGS } from '../types'
import { LANG_INFO } from '../i18n'
import { useAppStore } from '../store/useAppStore'

export function LanguageScreen() {
  const setLang = useAppStore((s) => s.setLang)
  return (
    <section className="screen center">
      <div className="logo" aria-hidden>
        Aa✓
      </div>
      <h1 className="multi-title">
        ¿Qué idioma hablas?
        <span>What language do you speak?</span>
        <span>Que idioma você fala?</span>
        <span>Quelle langue parles-tu ?</span>
      </h1>
      <div className="lang-grid">
        {LANGS.map((l) => (
          <button key={l} className="lang-card" lang={l} onClick={() => setLang(l)}>
            <span className={`lang-badge big-badge l-${l}`} aria-hidden>
              {LANG_INFO[l].code}
            </span>
            <strong>{LANG_INFO[l].name}</strong>
            <small>{LANG_INFO[l].speak}</small>
          </button>
        ))}
      </div>
    </section>
  )
}
