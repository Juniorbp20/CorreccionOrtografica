import { describe, expect, it } from 'vitest'
import { checkAnswer, correctView, diffWords, stripAccents, writtenView } from './check'

describe('checkAnswer', () => {
  it('acepta la respuesta sin importar mayúsculas ni espacios', () => {
    expect(checkAnswer('  Cambio ', 'cambio')).toBe('correct')
    expect(checkAnswer('CANCIÓN', 'canción')).toBe('correct')
  })
  it('acepta tildes escritas como carácter compuesto (NFD)', () => {
    expect(checkAnswer('café', 'café')).toBe('correct')
  })
  it('distingue el fallo solo de tilde o diéresis', () => {
    expect(checkAnswer('cafe', 'café')).toBe('accent')
    expect(checkAnswer('pinguino', 'pingüino')).toBe('accent')
    expect(checkAnswer('musíca', 'música')).toBe('accent')
  })
  it('la ñ no es una tilde', () => {
    expect(stripAccents('cigüeña')).toBe('cigueña')
    expect(checkAnswer('ciguena', 'cigüeña')).toBe('wrong')
  })
  it('marca errores y respuestas vacías', () => {
    expect(checkAnswer('canbio', 'cambio')).toBe('wrong')
    expect(checkAnswer('   ', 'cambio')).toBe('empty')
  })
})

describe('diffWords', () => {
  const join = (parts: { kind: string; text: string }[]) =>
    parts.map((p) => (p.kind === 'same' ? p.text : `[${p.text}]`)).join('')

  it('señala la letra cambiada', () => {
    const d = diffWords('canbio', 'cambio')
    expect(join(writtenView(d))).toBe('ca[n]bio')
    expect(join(correctView(d))).toBe('ca[m]bio')
  })
  it('señala la letra que falta', () => {
    const d = diffWords('uevo', 'huevo')
    expect(join(writtenView(d))).toBe('uevo')
    expect(join(correctView(d))).toBe('[h]uevo')
  })
  it('señala la tilde que falta', () => {
    const d = diffWords('cafe', 'café')
    expect(join(writtenView(d))).toBe('caf[e]')
    expect(join(correctView(d))).toBe('caf[é]')
  })
  it('sin errores no marca nada', () => {
    expect(diffWords('libro', 'libro')).toEqual([{ kind: 'same', text: 'libro' }])
  })
})
