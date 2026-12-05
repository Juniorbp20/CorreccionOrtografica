import type { Profile } from '../types'
import { useT } from '../i18n'
import { getContent } from '../content'
import { dayKey } from '../lib/dates'
import { availableFreezes, levelFromXp, visibleStreak } from '../lib/progress'

export function HomeScreen({
  profile,
  onSettings,
  onPractice,
}: {
  profile: Profile
  onSettings: () => void
  onPractice: () => void
}) {
  const t = useT()
  const { progress } = profile
  const streak = visibleStreak(progress.streak)
  const { level, into, needed } = levelFromXp(progress.xp)
  const todayCount = progress.today.day === dayKey() ? progress.today.count : 0
  const goalPct = Math.min(100, Math.round((todayCount / progress.dailyGoal) * 100))

  const hasContent = getContent(profile.lang) !== null
  const modes = [
    { icon: '✏️', title: t.modePractice, desc: t.modePracticeDesc, color: 'var(--c-green)', onClick: hasContent ? onPractice : undefined },
    { icon: '📚', title: t.modeLearn, desc: t.modeLearnDesc, color: 'var(--c-blue)' },
    { icon: '🔁', title: t.modeReview, desc: t.modeReviewDesc, color: 'var(--c-orange)' },
    { icon: '🏆', title: t.modeTest, desc: t.modeTestDesc, color: 'var(--c-purple)' },
  ] as { icon: string; title: string; desc: string; color: string; onClick?: () => void }[]

  return (
    <section className={`screen ${profile.ageGroup}`}>
      <header className="topbar">
        <div className="who">
          <span className="avatar" aria-hidden>
            {profile.avatar}
          </span>
          <h1>{t.hello(profile.name)}</h1>
        </div>
        <button className="ghost icon" onClick={onSettings} aria-label={t.settings} title={t.settings}>
          ⚙️
        </button>
      </header>

      <div className="stats">
        <div className={`stat streak ${streak > 0 ? 'on' : ''}`}>
          <span className="big" aria-hidden>
            🔥
          </span>
          <div>
            <strong>{t.streakDays(streak)}</strong>
            <small>🛡️ {t.freezes(availableFreezes(progress.streak))}</small>
          </div>
        </div>
        <div className="stat">
          <span className="big" aria-hidden>
            ⭐
          </span>
          <div className="grow">
            <strong>
              {t.level(level)} · {progress.xp} XP
            </strong>
            <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={needed} aria-valuenow={into}>
              <span style={{ width: `${(into / needed) * 100}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="goal">
        <span>{goalPct >= 100 ? t.goalDone : t.goalToday(todayCount, progress.dailyGoal)}</span>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={goalPct}>
          <span style={{ width: `${goalPct}%` }} />
        </div>
      </div>

      <div className="modes">
        {modes.map((m) => (
          <button
            key={m.title}
            className="mode-card"
            style={{ ['--mode' as string]: m.color }}
            disabled={!m.onClick}
            onClick={m.onClick}
          >
            <span className="big" aria-hidden>
              {m.icon}
            </span>
            <strong>{m.title}</strong>
            <small>{m.desc}</small>
            {!m.onClick && <em className="soon">{t.comingSoon}</em>}
          </button>
        ))}
      </div>
    </section>
  )
}
