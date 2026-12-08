/** Normaliza para comparar: sin espacios sobrantes, minúsculas y Unicode NFC. */
export function normalize(s: string): string {
  return s.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

/** Quita tildes y diéresis (pero conserva la ñ). */
export function stripAccents(s: string): string {
  return s
    .normalize('NFD')
    .replace(/ñ/g, 'ñ')
    .replace(/Ñ/g, 'Ñ')
    .replace(/[̀-ͯ]/g, '')
    .normalize('NFC')
}

export type Verdict = 'correct' | 'accent' | 'wrong' | 'empty'

/**
 * Compara la respuesta con la forma correcta. Las tildes cuentan: si solo
 * falla una tilde o diéresis, el veredicto es 'accent' (también es un error,
 * pero se explica de forma específica).
 */
export function checkAnswer(answer: string, correct: string): Verdict {
  const a = normalize(answer)
  const c = normalize(correct)
  if (!a) return 'empty'
  if (a === c) return 'correct'
  if (stripAccents(a) === stripAccents(c)) return 'accent'
  return 'wrong'
}

export type DiffPart = { kind: 'same' | 'missing' | 'extra'; text: string }

/**
 * Diferencias letra a letra (LCS) entre lo escrito y lo correcto.
 * - same: letra bien puesta
 * - extra: letra que sobra o está mal en lo escrito
 * - missing: letra que falta (aparece en lo correcto)
 */
export function diffWords(written: string, correct: string): DiffPart[] {
  const a = [...normalize(written)]
  const b = [...normalize(correct)]
  const n = a.length
  const m = b.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])

  const parts: DiffPart[] = []
  const push = (kind: DiffPart['kind'], ch: string) => {
    const last = parts[parts.length - 1]
    if (last && last.kind === kind) last.text += ch
    else parts.push({ kind, text: ch })
  }
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      push('same', a[i])
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      push('extra', a[i++])
    } else {
      push('missing', b[j++])
    }
  }
  while (i < n) push('extra', a[i++])
  while (j < m) push('missing', b[j++])
  return parts
}

/** Vista de lo escrito: letras correctas y letras sobrantes/erróneas. */
export function writtenView(parts: DiffPart[]) {
  return parts.filter((p) => p.kind !== 'missing')
}

/** Vista de la forma correcta: letras comunes y letras que faltaban. */
export function correctView(parts: DiffPart[]) {
  return parts.filter((p) => p.kind !== 'extra')
}
