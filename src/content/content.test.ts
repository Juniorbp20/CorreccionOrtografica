import { describe, expect, it } from 'vitest'
import { CONTENT } from '.'
import { normalize } from '../lib/check'

describe.each(Object.values(CONTENT))('contenido $lang', (c) => {
  it('tiene suficientes reglas y palabras para niños y adultos', () => {
    expect(Object.keys(c.rules).length).toBeGreaterThanOrEqual(10)
    expect(c.words.filter((w) => w.level <= 2).length).toBeGreaterThanOrEqual(60)
    expect(c.words.length).toBeGreaterThanOrEqual(100)
  })

  it('cada regla tiene textos, truco y ejemplos', () => {
    for (const r of Object.values(c.rules)) {
      expect(r.title && r.kid && r.adult && r.tip, r.id).toBeTruthy()
      expect(r.examples.length, r.id).toBeGreaterThanOrEqual(2)
    }
  })

  it('no repite palabras', () => {
    const ids = c.words.map((w) => normalize(w.correct))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('los errores son distintos de la palabra y nunca coinciden con otra palabra del banco', () => {
    const correct = new Set(c.words.map((w) => normalize(w.correct)))
    for (const w of c.words) {
      expect(w.wrong.length, w.correct).toBeGreaterThan(0)
      expect(new Set(w.wrong).size, w.correct).toBe(w.wrong.length)
      for (const bad of w.wrong) {
        expect(normalize(bad), w.correct).not.toBe(normalize(w.correct))
        expect(correct.has(normalize(bad)), `${bad} es otra palabra del banco`).toBe(false)
      }
    }
  })

  it('todas las reglas citadas existen', () => {
    for (const w of c.words) for (const r of w.rules) expect(c.rules[r], `${w.correct} → ${r}`).toBeDefined()
  })

  it('cada regla tiene al menos 2 palabras aptas para niños', () => {
    // Las reglas solo para adultos no aplican hoy; si se añade una, este test lo dirá.
    for (const id of Object.keys(c.rules)) {
      const kidWords = c.words.filter((w) => w.rules[0] === id && w.level <= 2)
      expect(kidWords.length, id).toBeGreaterThanOrEqual(2)
    }
  })
})
