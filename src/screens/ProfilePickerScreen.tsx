import { useT, LANG_INFO } from '../i18n'
import { useAppStore } from '../store/useAppStore'

export function ProfilePickerScreen({ onAdd }: { onAdd: () => void }) {
  const t = useT()
  const profiles = useAppStore((s) => s.profiles)
  const selectProfile = useAppStore((s) => s.selectProfile)

  return (
    <section className="screen center">
      <h1>{t.whoPlays}</h1>
      <div className="profile-grid">
        {profiles.map((p) => (
          <button key={p.id} className="profile-card" onClick={() => selectProfile(p.id)}>
            <span className="big" aria-hidden>
              {p.avatar}
            </span>
            <strong>{p.name}</strong>
            <small>
              <span className={`lang-badge l-${p.lang}`}>{LANG_INFO[p.lang].code}</span> {p.ageGroup === 'kid' ? t.kid : t.adult}
            </small>
          </button>
        ))}
        <button className="profile-card add" onClick={onAdd}>
          <span className="big" aria-hidden>
            ＋
          </span>
          <strong>{t.addProfile}</strong>
        </button>
      </div>
    </section>
  )
}
