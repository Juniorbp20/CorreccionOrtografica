import { useEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from 'react'
import type { Profile } from '../types'
import { useT } from '../i18n'
import { getContent, type LangContent } from '../content'
import { useAppStore } from '../store/useAppStore'
import { pendingMistakes } from '../lib/progress'
import { checkAnswer, correctView, diffWords, writtenView, type Verdict } from '../lib/check'
import {
  XP,
  answerExercise,
  missedWords,
  nextExercise,
  pickWords,
  startSession,
  type Exercise,
  type Session,
} from '../lib/session'
import { canSpeak, speak } from '../lib/speech'

interface Feedback {
  verdict: Verdict
  answer: string
  xp: number
  praise: string
}

/** Crea una ronda con el perfil tal como está guardado ahora (incluye sus fallos). */
function makeRound(profileId: string, voice: boolean): Session | null {
  const p = useAppStore.getState().profiles.find((x) => x.id === profileId)
  const content = p && getContent(p.lang)
  if (!p || !content) return null
  const words = pickWords(content, p.ageGroup, pendingMistakes(p.progress))
  return startSession(words, p.ageGroup, voice)
}

export function PracticeScreen({ profile, onExit }: { profile: Profile; onExit: () => void }) {
  const t = useT()
  const content = getContent(profile.lang)
  const [voice, setVoice] = useState<boolean | null>(null)
  const [session, setSession] = useState<Session | null>(null)

  // Empieza la primera ronda cuando ya se sabe si hay voz para el dictado.
  const { id: profileId, lang } = profile
  useEffect(() => {
    let alive = true
    canSpeak(lang).then((ok) => {
      if (!alive) return
      setVoice(ok)
      setSession(makeRound(profileId, ok))
    })
    return () => {
      alive = false
    }
  }, [profileId, lang])

  const newRound = () => setSession(makeRound(profileId, voice === true))

  if (!content) {
    return (
      <section className="screen center">
        <p className="big" aria-hidden>
          🚧
        </p>
        <h1>{t.noContent}</h1>
        <button className="primary" onClick={onExit}>
          {t.backHome}
        </button>
      </section>
    )
  }
  if (!session) return <section className="screen center" aria-busy="true" />

  if (session.status !== 'playing') {
    return <Summary session={session} content={content} profile={profile} onAgain={newRound} onExit={onExit} />
  }
  return (
    <Round
      key={session.index}
      session={session}
      content={content}
      profile={profile}
      voice={voice === true}
      onChange={setSession}
      onExit={onExit}
    />
  )
}

function Round({
  session,
  content,
  profile,
  voice,
  onChange,
  onExit,
}: {
  session: Session
  content: LangContent
  profile: Profile
  voice: boolean
  onChange: (s: Session) => void
  onExit: () => void
}) {
  const t = useT()
  const recordAnswer = useAppStore((s) => s.recordAnswer)
  const ex = session.queue[session.index]
  const [input, setInput] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [current, setCurrent] = useState(session)
  const inputRef = useRef<HTMLInputElement>(null)
  const continueRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (ex.type === 'listen') speak(ex.word.correct, profile.lang)
  }, [ex, profile.lang])

  useEffect(() => {
    if (feedback) continueRef.current?.focus()
  }, [feedback])

  function submit(answer: string) {
    if (feedback) return
    const verdict = checkAnswer(answer, ex.word.correct)
    if (verdict === 'empty') {
      inputRef.current?.focus()
      return
    }
    const next = answerExercise(session, verdict, answer.trim())
    const xp = next.xp - session.xp
    recordAnswer(profile.id, { wordId: ex.word.id, correct: verdict === 'correct', xp })
    setCurrent(next)
    setFeedback({ verdict, answer: answer.trim(), xp, praise: t.praise[Math.floor(Math.random() * t.praise.length)] })
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    submit(input)
  }

  function quit() {
    if (session.answers.length === 0 || window.confirm(t.quitConfirm)) onExit()
  }

  const total = current.queue.length
  const pct = (session.index / total) * 100

  return (
    <section className={`screen practice ${profile.ageGroup}`}>
      <header className="practice-top">
        <button className="ghost" onClick={quit} aria-label={t.quit} title={t.quit}>
          ✕
        </button>
        <div className="bar grow" role="progressbar" aria-label={t.progressLabel(session.index + 1, total)} aria-valuemin={0} aria-valuemax={total} aria-valuenow={session.index}>
          <span style={{ width: `${pct}%` }} />
        </div>
        <span className="lives" aria-label={t.lives(current.lives)} title={t.lives(current.lives)}>
          ❤️ {current.lives}
        </span>
      </header>

      <div className="exercise">
        {ex.retry && <span className="tag">🔁 {t.retryTag}</span>}
        <ExercisePrompt ex={ex} lang={profile.lang} voice={voice} />

        {ex.type === 'choose' ? (
          <div className="options">
            {ex.options!.map((o) => {
              const state = !feedback
                ? ''
                : o === ex.word.correct
                  ? 'right'
                  : o === feedback.answer
                    ? 'wrong'
                    : 'dim'
              return (
                <button key={o} className={`option ${state}`} disabled={!!feedback} onClick={() => submit(o)}>
                  {o}
                </button>
              )
            })}
          </div>
        ) : (
          <form onSubmit={onSubmit} className="answer-form">
            <input
              ref={inputRef}
              className={`answer ${feedback ? (feedback.verdict === 'correct' ? 'right' : 'wrong') : ''}`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
              disabled={!!feedback}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              lang={profile.lang}
              maxLength={40}
            />
            {!feedback && (
              <button className="primary wide" disabled={!input.trim()}>
                {t.check}
              </button>
            )}
          </form>
        )}
      </div>

      {feedback && (
        <FeedbackPanel
          ex={ex}
          feedback={feedback}
          content={content}
          profile={profile}
          continueRef={continueRef}
          onContinue={() => onChange(nextExercise(current))}
        />
      )}
    </section>
  )
}

function ExercisePrompt({ ex, lang, voice }: { ex: Exercise; lang: Profile['lang']; voice: boolean }) {
  const t = useT()
  if (ex.type === 'fix') {
    return (
      <>
        <p className="prompt">{t.promptFix}</p>
        <p className="shown-word" lang={lang}>
          {ex.shown}
        </p>
      </>
    )
  }
  if (ex.type === 'choose') return <p className="prompt">{t.promptChoose}</p>
  return (
    <>
      <p className="prompt">{t.promptListen}</p>
      {voice && (
        <div className="row gap center-row">
          <button type="button" className="secondary big-btn" onClick={() => speak(ex.word.correct, lang)}>
            🔊 {t.listen}
          </button>
          <button type="button" className="ghost" onClick={() => speak(ex.word.correct, lang, true)}>
            🐢 {t.listenSlow}
          </button>
        </div>
      )}
    </>
  )
}

function Letters({ parts, mark }: { parts: { kind: string; text: string }[]; mark: 'extra' | 'missing' }) {
  return (
    <span className="letters">
      {parts.map((p, i) => (
        <span key={i} className={p.kind === mark ? `mark-${mark}` : undefined}>
          {p.text}
        </span>
      ))}
    </span>
  )
}

function FeedbackPanel({
  ex,
  feedback,
  content,
  profile,
  continueRef,
  onContinue,
}: {
  ex: Exercise
  feedback: Feedback
  content: LangContent
  profile: Profile
  continueRef: RefObject<HTMLButtonElement | null>
  onContinue: () => void
}) {
  const t = useT()
  const ok = feedback.verdict === 'correct'
  const [ruleId, ...extra] = ex.word.rules
  const rule = content.rules[ruleId]
  const parts = useMemo(() => diffWords(feedback.answer, ex.word.correct), [feedback.answer, ex.word.correct])
  const examples = rule.examples.filter((w) => w !== ex.word.correct).slice(0, 3)

  return (
    <div className={`feedback ${ok ? 'ok' : 'bad'}`} role="status" aria-live="polite">
      <div className="feedback-head">
        <strong>{ok ? `✅ ${feedback.praise}` : feedback.verdict === 'accent' ? `🧐 ${t.accentTitle}` : `💡 ${t.wrongTitle}`}</strong>
        {feedback.xp > 0 && <span className="xp-pill">{t.xpGain(feedback.xp)}</span>}
      </div>

      {!ok && (
        <>
          <dl className="compare">
            <dt>{ex.type === 'choose' ? t.youChose : t.youWrote}</dt>
            <dd lang={profile.lang}>
              <Letters parts={writtenView(parts)} mark="extra" />
            </dd>
            <dt>{t.rightIs}</dt>
            <dd lang={profile.lang}>
              <Letters parts={correctView(parts)} mark="missing" />
              <button
                type="button"
                className="ghost speak"
                onClick={() => speak(ex.word.correct, profile.lang)}
                aria-label={t.listen}
                title={t.listen}
              >
                🔊
              </button>
            </dd>
          </dl>

          <div className="rule">
            <h3>
              {t.ruleLabel}: {rule.title}
            </h3>
            <p>{profile.ageGroup === 'kid' ? rule.kid : rule.adult}</p>
            <p className="tip">
              <strong>💡 {t.tipLabel}:</strong> {rule.tip}
            </p>
            {examples.length > 0 && (
              <p className="examples">
                <strong>{t.examplesLabel}:</strong>{' '}
                <span lang={profile.lang}>{examples.join(' · ')}</span>
              </p>
            )}
            {extra.length > 0 && (
              <p className="examples">
                <strong>{t.alsoRule}:</strong> {extra.map((id) => content.rules[id]?.title).filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
        </>
      )}

      {ok && <p className="rule-mini">📘 {rule.title}</p>}

      <button ref={continueRef} className="primary wide" onClick={onContinue}>
        {t.continue}
      </button>
    </div>
  )
}

function Summary({
  session,
  content,
  profile,
  onAgain,
  onExit,
}: {
  session: Session
  content: LangContent
  profile: Profile
  onAgain: () => void
  onExit: () => void
}) {
  const t = useT()
  const addXp = useAppStore((s) => s.addXp)
  const awarded = useRef(false)
  const finished = session.status === 'finished'
  const firstTry = session.answers.filter((a) => !a.retry)
  const okFirst = firstTry.filter((a) => a.correct).length
  const perfect = finished && session.answers.every((a) => a.correct)
  const missed = missedWords(session)

  // La bonificación por terminar se guarda una sola vez.
  useEffect(() => {
    if (finished && !awarded.current) {
      awarded.current = true
      addXp(profile.id, XP.finish + (perfect ? XP.perfect : 0))
    }
  }, [finished, perfect, addXp, profile.id])

  return (
    <section className={`screen center summary ${profile.ageGroup}`}>
      <p className="big trophy" aria-hidden>
        {finished ? (perfect ? '🏆' : '🎉') : '💪'}
      </p>
      <h1>{finished ? t.roundDone : t.outOfLives}</h1>
      {!finished && <p className="muted">{t.outOfLivesHelp}</p>}

      <div className="summary-stats">
        <div className="stat">
          <span className="big" aria-hidden>
            🎯
          </span>
          <strong>{t.scoreLine(okFirst, firstTry.length)}</strong>
        </div>
        <div className="stat">
          <span className="big" aria-hidden>
            ⭐
          </span>
          <strong>{t.xpEarned(session.xp)}</strong>
        </div>
      </div>
      {perfect && <p className="notice ok">{t.perfectRound}</p>}

      {missed.length > 0 && (
        <div className="card review-list">
          <h2>{t.toReview}</h2>
          <ul>
            {missed.map((w) => (
              <li key={w.id}>
                <strong lang={profile.lang}>{w.correct}</strong>
                <small>{content.rules[w.rules[0]].title}</small>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="row gap center-row">
        <button className="primary" onClick={onAgain} autoFocus>
          {t.playAgain}
        </button>
        <button className="secondary" onClick={onExit}>
          {t.backHome}
        </button>
      </div>
    </section>
  )
}
