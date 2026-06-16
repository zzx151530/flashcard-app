import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { buildIndex } from './lib/content'
import type { Content } from './types'

const here = dirname(fileURLToPath(import.meta.url))
const content = JSON.parse(
  readFileSync(join(here, '..', 'public', 'content.json'), 'utf8'),
) as Content

describe('content.json 规则校验', () => {
  const index = buildIndex(content)

  it('填空题答案必须唯一（answer 数组恰好 1 个）', () => {
    const offenders = index.questions
      .filter((m) => m.question.type === 'cloze')
      .filter((m) => (m.question as { answer: string[] }).answer.length !== 1)
      .map((m) => m.question.id)
    expect(offenders).toEqual([])
  })

  it('小卡是知识点：正面不含填空占位 ___', () => {
    const offenders = index.cards
      .filter((m) => /_{3,}/.test(m.card.front))
      .map((m) => m.card.id)
    expect(offenders).toEqual([])
  })

  it('id 全局唯一，且每道题 kpId 指向真实知识点', () => {
    const cardIds = index.cards.map((m) => m.card.id)
    const qIds = index.questions.map((m) => m.question.id)
    expect(new Set(cardIds).size).toBe(cardIds.length)
    expect(new Set(qIds).size).toBe(qIds.length)
    const kpIds = new Set<string>()
    for (const d of content.decks)
      for (const mod of d.modules)
        for (const kp of mod.knowledgePoints) kpIds.add(kp.id)
    for (const m of index.questions) expect(kpIds.has(m.question.kpId)).toBe(true)
  })

  it('每个学科都有卡片与题目', () => {
    for (const deck of content.decks) {
      const cards = index.cards.filter((m) => m.deckId === deck.id)
      const qs = index.questions.filter((m) => m.deckId === deck.id)
      expect(cards.length).toBeGreaterThan(0)
      expect(qs.length).toBeGreaterThan(0)
    }
  })
})
