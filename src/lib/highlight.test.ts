import { describe, it, expect } from 'vitest'
import { highlight } from './highlight'

describe('highlight', () => {
  it('round-trips the source exactly', () => {
    const src = 'def f(x):\n    return x * 2  # double'
    expect(highlight(src, 'python').map((t) => t.text).join('')).toBe(src)
  })

  it('colors comments, strings, numbers, keywords and function calls', () => {
    const toks = highlight('print("hi", 42)  # note', 'python')
    const byText = (t: string) => toks.find((x) => x.text === t)
    expect(byText('print')?.color).toBeTruthy() // function call
    expect(byText('"hi"')?.color).toBeTruthy() // string
    expect(byText('42')?.color).toBeTruthy() // number
    expect(toks.some((t) => t.text.includes('# note') && t.color)).toBe(true) // comment
  })

  it('marks python keywords', () => {
    const toks = highlight('return None', 'python')
    expect(toks.find((t) => t.text === 'return')?.color).toBeTruthy()
    expect(toks.find((t) => t.text === 'None')?.color).toBeTruthy()
  })
})
