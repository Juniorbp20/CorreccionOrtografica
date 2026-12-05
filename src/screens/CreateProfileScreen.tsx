import { useState, type FormEvent } from 'react'
import type { AgeGroup } from '../types'
import { useT } from '../i18n'
import { useAppStore } from '../store/useAppStore'
import { AVATARS } from '../components/avatars'

export function CreateProfileScreen({ onDone, onCancel }: { onDone: () => void; onCancel?: () => void }) {
  const t = useT()
  const createProfile = useAppStore((s) => s.createProfile)
  const setLangNull = () => useAppStore.setState({ lang: null })
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState<string>(AVATARS[0])
  const [ageGroup, setAgeGroup] = useState<AgeGroup | null>(null)

  const valid = name.trim().length > 0 && ageGroup !== null

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    createProfile({ name: name.slice(0, 24), avatar, ageGroup })
    onDone()
  }

  return (
    <form className="screen" onSubmit={submit}>
      <header className="topbar">
        <button type="button" className="ghost" onClick={onCancel ?? setLangNull}>
          ← {onCancel ? t.cancel : t.back}
        </button>
      </header>
      <h1>{t.createTitle}</h1>

      <label className="field">
        <span>{t.nameLabel}</span>
        <input
          value={name}
          maxLength={24}
          autoFocus
          autoComplete="off"
          placeholder={t.namePlaceholder}
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <fieldset className="field">
        <legend>{t.avatarLabel}</legend>
        <div className="avatar-grid">
          {AVATARS.map((a) => (
            <button
              type="button"
              key={a}
              className={`avatar-btn ${a === avatar ? 'selected' : ''}`}
              aria-pressed={a === avatar}
              onClick={() => setAvatar(a)}
            >
              {a}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>{t.ageLabel}</legend>
        <div className="age-grid">
          {(['kid', 'adult'] as const).map((g) => (
            <button
              type="button"
              key={g}
              className={`age-card ${ageGroup === g ? 'selected' : ''}`}
              aria-pressed={ageGroup === g}
              onClick={() => setAgeGroup(g)}
            >
              <span className="big" aria-hidden>
                {g === 'kid' ? '🧒' : '🧑'}
              </span>
              <strong>{g === 'kid' ? t.kid : t.adult}</strong>
              <small>{g === 'kid' ? t.kidDesc : t.adultDesc}</small>
            </button>
          ))}
        </div>
      </fieldset>

      <button className="primary wide" disabled={!valid}>
        {t.create}
      </button>
    </form>
  )
}
