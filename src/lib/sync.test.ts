import { describe, it, expect } from 'vitest'
import { mergeProgress, mergeInbox } from './sync'
import type { InboxItem, Progress, StoredCard } from '../types'

const card = (due: string, last: string | null, reps = 1): StoredCard => ({
  due,
  stability: 1,
  difficulty: 5,
  elapsed_days: 0,
  scheduled_days: 1,
  reps,
  lapses: 0,
  state: 2,
  last_review: last,
})

describe('mergeProgress', () => {
  it('keeps the card with the newer last_review', () => {
    const local: Progress = {
      cards: { c1: card('2026-06-16', '2026-06-16T10:00:00Z', 3) },
      wrongAnswers: [],
      reviewLog: [],
      lastSync: '2026-06-16T10:00:00Z',
    }
    const remote: Progress = {
      cards: {
        c1: card('2026-06-15', '2026-06-15T10:00:00Z', 2),
        c2: card('2026-06-20', '2026-06-14T10:00:00Z', 1),
      },
      wrongAnswers: [],
      reviewLog: [],
      lastSync: '2026-06-15T10:00:00Z',
    }
    const m = mergeProgress(local, remote)
    expect(m.cards.c1.reps).toBe(3) // 本地更新
    expect(m.cards.c2).toBeDefined() // 远端独有保留
    expect(m.lastSync).toBe('2026-06-16T10:00:00Z') // 取较新
  })

  it('dedupes wrongAnswers by questionId keeping the latest wrongAt', () => {
    const local: Progress = {
      cards: {},
      wrongAnswers: [{ questionId: 'q1', myAnswer: 'new', wrongAt: '2026-06-16T10:00:00Z', resolved: false }],
      reviewLog: [],
      lastSync: '',
    }
    const remote: Progress = {
      cards: {},
      wrongAnswers: [
        { questionId: 'q1', myAnswer: 'old', wrongAt: '2026-06-10T10:00:00Z', resolved: true },
        { questionId: 'q2', myAnswer: 'r', wrongAt: '2026-06-12T10:00:00Z', resolved: false },
      ],
      reviewLog: [],
      lastSync: '',
    }
    const m = mergeProgress(local, remote)
    const q1 = m.wrongAnswers.filter((w) => w.questionId === 'q1')
    expect(q1).toHaveLength(1)
    expect(q1[0].myAnswer).toBe('new') // 最新一条
    expect(m.wrongAnswers.some((w) => w.questionId === 'q2')).toBe(true)
  })

  it('unions reviewLog and dedupes by cardId+reviewedAt, sorted ascending', () => {
    const shared = { cardId: 'c', rating: 3, reviewedAt: '2026-06-15T10:00:00Z' }
    const local: Progress = {
      cards: {}, wrongAnswers: [], lastSync: '',
      reviewLog: [shared, { cardId: 'c', rating: 1, reviewedAt: '2026-06-16T10:00:00Z' }],
    }
    const remote: Progress = {
      cards: {}, wrongAnswers: [], lastSync: '',
      reviewLog: [shared, { cardId: 'c', rating: 2, reviewedAt: '2026-06-14T10:00:00Z' }],
    }
    const m = mergeProgress(local, remote)
    expect(m.reviewLog).toHaveLength(3) // shared 去重
    expect(m.reviewLog[0].reviewedAt).toBe('2026-06-14T10:00:00Z') // 升序
    expect(m.reviewLog[2].reviewedAt).toBe('2026-06-16T10:00:00Z')
  })
})

describe('mergeInbox', () => {
  it('unions by id, sorted by createdAt ascending', () => {
    const local: InboxItem[] = [
      { id: '1', text: 'a', createdAt: '2026-06-16T10:00:00Z' },
      { id: '2', text: 'b', createdAt: '2026-06-16T12:00:00Z' },
    ]
    const remote: InboxItem[] = [
      { id: '1', text: 'a', createdAt: '2026-06-16T10:00:00Z' },
      { id: '3', text: 'c', createdAt: '2026-06-15T10:00:00Z' },
    ]
    const m = mergeInbox(local, remote)
    expect(m.map((i) => i.id)).toEqual(['3', '1', '2'])
  })
})
