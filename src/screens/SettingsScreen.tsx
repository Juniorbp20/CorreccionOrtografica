import { useRef, useState, type ChangeEvent } from 'react'
import { LANGS, type Profile } from '../types'
import { LANG_INFO, STRINGS, useT } from '../i18n'
import { makeBackup, parseBackup, useAppStore } from '../store/useAppStore'
import { dayKey } from '../lib/dates'

const GOALS = [5, 10, 15, 20]

export function SettingsScreen({ profile, onBack }: { profile: Profile; onBack: () => void }) {
  const t = useT()
  const { setLang, updateProfile, deleteProfile, selectProfile, replaceAll } = useAppStore.getState()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  function exportBackup() {
    const { lang, profiles, activeProfileId } = useAppStore.getState()
    const blob = new Blob([JSON.stringify(makeBackup({ lang, profiles, activeProfileId }), null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ortografia-${dayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function importBackup(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = parseBackup(await file.text())
      if (!window.confirm(t.importConfirm)) return
      replaceAll(data)
      setMessage({ kind: 'ok', text: (data.lang ? STRINGS[data.lang] : t).importOk })
    } catch (err) {
      setMessage({ kind: 'error', text: (err as Error).message === 'newer' ? t.importNewer : t.importInvalid })
    }
  }

  function remove() {
    if (window.confirm(t.deleteConfirm(profile.name))) deleteProfile(profile.id)
  }

  return (
    <section className="screen">
      <header className="topbar">
        <button className="ghost" onClick={onBack}>
          ← {t.back}
        </button>
        <h1>{t.settings}</h1>
        <span />
      </header>

      <div className="card">
        <h2>{t.language}</h2>
        <div className="chips">
          {LANGS.map((l) => (
            <button
              key={l}
              className={`chip ${profile.lang === l ? 'selected' : ''}`}
              aria-pressed={profile.lang === l}
              onClick={() => setLang(l)}
            >
              <span className={`lang-badge l-${l}`}>{LANG_INFO[l].code}</span> {LANG_INFO[l].name}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>{t.profile}</h2>
        <p className="row">
          <span className="avatar" aria-hidden>
            {profile.avatar}
          </span>
          <strong>{profile.name}</strong>
        </p>
        <h3>{t.ageGroup}</h3>
        <div className="chips">
          {(['kid', 'adult'] as const).map((g) => (
            <button
              key={g}
              className={`chip ${profile.ageGroup === g ? 'selected' : ''}`}
              aria-pressed={profile.ageGroup === g}
              onClick={() => updateProfile(profile.id, { ageGroup: g })}
            >
              {g === 'kid' ? `🧒 ${t.kid}` : `🧑 ${t.adult}`}
            </button>
          ))}
        </div>
        <h3>{t.dailyGoal}</h3>
        <div className="chips">
          {GOALS.map((n) => (
            <button
              key={n}
              className={`chip ${profile.progress.dailyGoal === n ? 'selected' : ''}`}
              aria-pressed={profile.progress.dailyGoal === n}
              onClick={() => updateProfile(profile.id, { progress: { ...profile.progress, dailyGoal: n } })}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="row gap">
          <button className="secondary" onClick={() => selectProfile(null)}>
            👥 {t.switchProfile}
          </button>
          <button className="danger" onClick={remove}>
            {t.deleteProfile}
          </button>
        </div>
      </div>

      <div className="card">
        <h2>{t.backup}</h2>
        <p className="muted">{t.backupHelp}</p>
        <div className="row gap">
          <button className="secondary" onClick={exportBackup}>
            ⬇️ {t.exportBtn}
          </button>
          <button className="secondary" onClick={() => fileRef.current?.click()}>
            ⬆️ {t.importBtn}
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importBackup} />
        </div>
        {message && (
          <p className={`notice ${message.kind}`} role="status">
            {message.text}
          </p>
        )}
      </div>
    </section>
  )
}
