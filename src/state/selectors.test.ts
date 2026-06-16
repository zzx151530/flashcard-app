import { describe, it, expect } from 'vitest'
import { buildIndex } from '../lib/content'
import type { Content, Progress, Settings, StoredCard } from '../types'
import {
  deckStats,
  homeSummary,
  buildReviewQueue,
  nextNewCards,
  groupWrong,
  unresolvedWrongCount,
  deckMastery,
  recentAccuracy,
  heatmap,
  accuracySpark,
} from './selectors'

const content: Content = {
  version: 't',
  decks: [
    {
      id: 'A',
      name: '英语语法',
      modules: [
        {
          id: 'mA',
          name: '时态',
          knowledgePoints: [
            {
              id: 'kA',
              name: 'kp',
              cards: [
                { id: 'a1', front: 'a1 ___', back: 'x' },
                { id: 'a2', front: 'a2 ___', back: 'x' },
                { id: 'a3', front: 'a3 ___', back: 'x' },
              ],
              questions: [
                { id: 'qa1', kpId: 'kA', type: 'mcq', stem: 's', options: ['a', 'b'], answer: 1, explanation: 'e' },
                { id: 'qa2', kpId: 'kA', type: 'cloze', stem: 's ___', answer: ['at'], explanation: 'e' },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'B',
      name: 'Python',
      modules: [
        {
          id: 'mB',
          name: '基础',
          knowledgePoints: [
            {
              id: 'kB',
              name: 'kp',
              cards: [{ id: 'b1', front: 'b1 ___', back: 'x' }],
              questions: [{ id: 'qb1', kpId: 'kB', type: 'short', stem: 's', answer: 'r', explanation: 'e' }],
            },
          ],
        },
      ],
    },
  ],
}

const index = buildIndex(content)
const settings = (disabled: string[] = []): Settings => ({ owner: '', repo: '', pat: '', disabledDecks: disabled })
const empty = (): Progress => ({ cards: {}, wrongAnswers: [], reviewLog: [], lastSync: '' })

const learned = (due: string, state = 2): StoredCard => ({
  due, stability: 5, difficulty: 5, elapsed_days: 1, scheduled_days: 1,
  reps: 2, lapses: 0, state, last_review: '2026-06-15T10:00:00Z',
})

describe('buildIndex', () => {
  it('flattens cards and questions with tags', () => {
    expect(index.cards).toHaveLength(4)
    expect(index.questions).toHaveLength(3)
    expect(index.cardById.get('a1')?.tag).toBe('英语语法 · 时态')
    expect(index.questionById.get('qb1')?.deckId).toBe('B')
  })
})

describe('deckStats', () => {
  const now = new Date('2026-06-16T12:00:00Z')
  it('counts new cards when progress is empty', () => {
    const s = deckStats(index, empty(), settings(), now)
    expect(s.find((d) => d.deckId === 'A')).toMatchObject({ due: 0, fresh: 3 })
    expect(s.find((d) => d.deckId === 'B')).toMatchObject({ due: 0, fresh: 1 })
  })
  it('counts a past-due learned card as due', () => {
    const p = empty()
    p.cards.a1 = learned('2026-06-15T00:00:00Z')
    const s = deckStats(index, p, settings(), now)
    expect(s.find((d) => d.deckId === 'A')).toMatchObject({ due: 1, fresh: 2 })
  })
  it('reflects disabled decks', () => {
    const s = deckStats(index, empty(), settings(['B']), now)
    expect(s.find((d) => d.deckId === 'B')?.enabled).toBe(false)
  })
})

describe('homeSummary', () => {
  const now = new Date('2026-06-16T12:00:00Z')
  it('sums due+fresh over enabled decks only', () => {
    const stats = deckStats(index, empty(), settings(['B']), now)
    const sum = homeSummary(stats, empty(), now)
    expect(sum.total).toBe(3) // A only
    expect(sum.fresh).toBe(3)
  })
})

describe('buildReviewQueue', () => {
  const now = new Date('2026-06-16T12:00:00Z')
  it('puts due cards first then a batch of new cards', () => {
    const p = empty()
    p.cards.a1 = learned('2026-06-15T00:00:00Z')
    const q = buildReviewQueue(index, p, settings(), 'all', now)
    expect(q[0]).toBe('a1') // due first
    expect(q).toContain('a2')
    expect(q).toContain('b1')
  })
  it('scopes to a single deck', () => {
    const q = buildReviewQueue(index, empty(), settings(), 'B', now)
    expect(q).toEqual(['b1'])
  })
  it('excludes disabled decks for scope=all', () => {
    const q = buildReviewQueue(index, empty(), settings(['B']), 'all', now)
    expect(q).not.toContain('b1')
  })
})

describe('nextNewCards', () => {
  it('returns unlearned cards not already in the exclude set', () => {
    const r = nextNewCards(index, empty(), settings(), 'all', new Set(['a1']))
    expect(r).not.toContain('a1')
    expect(r).toContain('a2')
  })
})

describe('groupWrong / unresolvedWrongCount', () => {
  it('groups by questionId with count, latest answer and resolved flag', () => {
    const p = empty()
    p.wrongAnswers = [
      { questionId: 'qa1', myAnswer: 'new', wrongAt: '2026-06-16T10:00:00Z', resolved: false },
      { questionId: 'qa1', myAnswer: 'old', wrongAt: '2026-06-10T10:00:00Z', resolved: false },
      { questionId: 'qb1', myAnswer: 'r', wrongAt: '2026-06-12T10:00:00Z', resolved: true },
    ]
    const g = groupWrong(index, p)
    const qa1 = g.find((x) => x.questionId === 'qa1')!
    expect(qa1.count).toBe(2)
    expect(qa1.myAnswer).toBe('new')
    expect(qa1.resolved).toBe(false)
    const qb1 = g.find((x) => x.questionId === 'qb1')!
    expect(qb1.resolved).toBe(true)
    expect(unresolvedWrongCount(index, p)).toBe(1)
  })
})

describe('deckMastery', () => {
  it('weights Review state higher than Learning, New as 0', () => {
    const p = empty()
    p.cards.a1 = learned('2026-06-20', 2) // Review
    const m = deckMastery(index, p)
    expect(m.find((d) => d.deckId === 'A')?.percent).toBe(33) // 1 of 3
    expect(m.find((d) => d.deckId === 'B')?.percent).toBe(0)
  })
})

describe('recentAccuracy', () => {
  it('counts ratings > 1 as recalled', () => {
    const p = empty()
    p.reviewLog = [
      { cardId: 'c', rating: 3, reviewedAt: '2026-06-16T10:00:00Z' },
      { cardId: 'c', rating: 1, reviewedAt: '2026-06-16T10:01:00Z' },
      { cardId: 'c', rating: 4, reviewedAt: '2026-06-16T10:02:00Z' },
    ]
    expect(recentAccuracy(p, 30)).toEqual({ percent: 67, sample: 3 })
  })
})

describe('heatmap', () => {
  it("marks today's cell with a non-zero level", () => {
    const now = new Date(2026, 5, 16, 12)
    const p = empty()
    p.reviewLog = [{ cardId: 'c', rating: 3, reviewedAt: new Date(2026, 5, 16, 9).toISOString() }]
    const cells = heatmap(p, 18, now)
    const today = cells.find((c) => c.date === '2026-06-16')
    expect(today).toBeDefined()
    expect(today!.level).toBeGreaterThanOrEqual(1)
  })
})

describe('accuracySpark', () => {
  it('returns bucketed percentages within 0..100', () => {
    const p = empty()
    p.reviewLog = Array.from({ length: 20 }, (_, i) => ({
      cardId: 'c', rating: i % 2 ? 3 : 1, reviewedAt: `2026-06-16T10:${String(i).padStart(2, '0')}:00Z`,
    }))
    const s = accuracySpark(p, 8)
    expect(s.length).toBeGreaterThan(0)
    expect(s.length).toBeLessThanOrEqual(8)
    for (const v of s) expect(v).toBeGreaterThanOrEqual(0), expect(v).toBeLessThanOrEqual(100)
  })
})
