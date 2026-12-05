import { describe, expect, it } from 'vitest'
import { levelFromXp, newProgress, recordExercises, visibleStreak } from './progress'
import { daysBetween, isoWeek } from './dates'

const day = (s: string) => new Date(`${s}T12:00:00`)

/** Cumple la meta diaria en cada fecha dada, en orden. */
function play(dates: string[]) {
  let p = newProgress()
  for (const d of dates) p = recordExercises(p, p.dailyGoal, day(d))
  return p
}

describe('dates', () => {
  it('cuenta días aunque cambie el mes o el horario', () => {
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1)
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2)
  })
  it('calcula la semana ISO', () => {
    expect(isoWeek(day('2026-12-04'))).toBe('2026-W49')
    expect(isoWeek(day('2027-01-01'))).toBe('2026-W53')
  })
})

describe('racha', () => {
  it('no avanza hasta cumplir la meta', () => {
    const p = recordExercises(newProgress(), 9, day('2026-12-01'))
    expect(p.streak.current).toBe(0)
    expect(recordExercises(p, 1, day('2026-12-01')).streak.current).toBe(1)
  })

  it('reinicia el contador diario al cambiar de día', () => {
    const p = recordExercises(newProgress(), 9, day('2026-12-01'))
    const next = recordExercises(p, 1, day('2026-12-02'))
    expect(next.today).toEqual({ day: '2026-12-02', count: 1 })
    expect(next.streak.current).toBe(0)
  })

  it('suma días consecutivos y cuenta la meta una sola vez por día', () => {
    let p = play(['2026-12-01', '2026-12-02', '2026-12-03'])
    p = recordExercises(p, 30, day('2026-12-03'))
    expect(p.streak.current).toBe(3)
    expect(p.streak.best).toBe(3)
  })

  it('usa el protector semanal si se salta un día', () => {
    const p = play(['2026-12-01', '2026-12-02', '2026-12-04'])
    expect(p.streak.current).toBe(3)
    expect(p.streak.freezes).toBe(0)
  })

  it('se reinicia si se saltan más días que protectores', () => {
    const p = play(['2026-12-01', '2026-12-02', '2026-12-05'])
    expect(p.streak.current).toBe(1)
    expect(p.streak.best).toBe(2)
  })

  it('recarga el protector la semana siguiente', () => {
    // 2026-12-04 es viernes (W49); 2026-12-09 miércoles (W50).
    const p = play(['2026-12-01', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-09'])
    expect(p.streak.current).toBe(7)
  })

  it('muestra 0 si la racha ya se perdió, sin tocar lo guardado', () => {
    const p = play(['2026-12-01', '2026-12-02'])
    expect(visibleStreak(p.streak, day('2026-12-03'))).toBe(2)
    expect(visibleStreak(p.streak, day('2026-12-04'))).toBe(2) // 1 día saltado, 1 protector
    expect(visibleStreak(p.streak, day('2026-12-05'))).toBe(0)
    expect(p.streak.current).toBe(2)
  })
})

describe('niveles', () => {
  it('cada nivel cuesta 100 XP más', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, into: 0, needed: 100 })
    expect(levelFromXp(100)).toEqual({ level: 2, into: 0, needed: 200 })
    expect(levelFromXp(350)).toEqual({ level: 3, into: 50, needed: 300 })
  })
})
