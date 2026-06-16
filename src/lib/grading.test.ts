import { describe, it, expect } from 'vitest'
import { norm, isClozeCorrect, isMcqCorrect, answerText, stemSummary } from './grading'
import type { Question } from '../types'

describe('norm', () => {
  it('trims, lowercases, collapses spaces, strips trailing punctuation', () => {
    expect(norm('  Have   Lived. ')).toBe('have lived')
    expect(norm('AT')).toBe('at')
    expect(norm('put off!')).toBe('put off')
    expect(norm('已掌握，')).toBe('已掌握')
  })
})

describe('isClozeCorrect', () => {
  it('matches any accepted answer after normalization', () => {
    expect(isClozeCorrect('At ', ['at'])).toBe(true)
    expect(isClozeCorrect('postpone.', ['put off', 'postpone'])).toBe(true)
    expect(isClozeCorrect('zzz', ['at'])).toBe(false)
    expect(isClozeCorrect('', ['at'])).toBe(false)
  })
})

describe('isMcqCorrect', () => {
  it('compares chosen index to answer index', () => {
    expect(isMcqCorrect(1, 1)).toBe(true)
    expect(isMcqCorrect(0, 1)).toBe(false)
  })
})

describe('answerText', () => {
  it('formats mcq as letter + option', () => {
    const q: Question = {
      id: 'q', kpId: 'k', type: 'mcq', stem: 's',
      options: ['a', 'b', 'c'], answer: 1, explanation: 'e',
    }
    expect(answerText(q)).toBe('B. b')
  })
  it('joins cloze answers with slash', () => {
    const q: Question = { id: 'q', kpId: 'k', type: 'cloze', stem: 's', answer: ['x', 'y'], explanation: 'e' }
    expect(answerText(q)).toBe('x / y')
  })
  it('returns short reference answer', () => {
    const q: Question = { id: 'q', kpId: 'k', type: 'short', stem: 's', answer: 'ref', explanation: 'e' }
    expect(answerText(q)).toBe('ref')
  })
})

describe('stemSummary', () => {
  it('replaces blanks and truncates long stems', () => {
    const q: Question = { id: 'q', kpId: 'k', type: 'cloze', stem: 'She is good _____ math.', answer: ['at'], explanation: 'e' }
    expect(stemSummary(q)).toBe('She is good ___ math.')
    const longQ: Question = { ...q, stem: 'x'.repeat(40) }
    expect(stemSummary(longQ).endsWith('…')).toBe(true)
    expect(stemSummary(longQ).length).toBeLessThanOrEqual(29)
  })
})
