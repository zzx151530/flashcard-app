// 内容索引：把 decks→modules→knowledgePoints→{cards,questions} 展平成便于查询的结构。
import type { Card, Content, Deck, Question } from '../types'

export interface CardMeta {
  card: Card
  deck: Deck
  deckId: string
  deckName: string
  moduleId: string
  moduleName: string
  kpId: string
  /** 标签：`学科 · 模块` */
  tag: string
}

export interface QuestionMeta {
  question: Question
  deck: Deck
  deckId: string
  deckName: string
  moduleId: string
  moduleName: string
  kpId: string
  tag: string
}

export interface ContentIndex {
  content: Content
  cards: CardMeta[]
  questions: QuestionMeta[]
  cardById: Map<string, CardMeta>
  questionById: Map<string, QuestionMeta>
  deckById: Map<string, Deck>
}

export function buildIndex(content: Content): ContentIndex {
  const cards: CardMeta[] = []
  const questions: QuestionMeta[] = []
  const cardById = new Map<string, CardMeta>()
  const questionById = new Map<string, QuestionMeta>()
  const deckById = new Map<string, Deck>()

  for (const deck of content.decks) {
    deckById.set(deck.id, deck)
    for (const mod of deck.modules) {
      const tag = `${deck.name} · ${mod.name}`
      for (const kp of mod.knowledgePoints) {
        for (const card of kp.cards) {
          const meta: CardMeta = {
            card,
            deck,
            deckId: deck.id,
            deckName: deck.name,
            moduleId: mod.id,
            moduleName: mod.name,
            kpId: kp.id,
            tag,
          }
          cards.push(meta)
          cardById.set(card.id, meta)
        }
        for (const question of kp.questions) {
          const meta: QuestionMeta = {
            question,
            deck,
            deckId: deck.id,
            deckName: deck.name,
            moduleId: mod.id,
            moduleName: mod.name,
            kpId: kp.id,
            tag,
          }
          questions.push(meta)
          questionById.set(question.id, meta)
        }
      }
    }
  }

  return { content, cards, questions, cardById, questionById, deckById }
}

/** 解析填空卡正面，拆出空格前后两段（占位为 3+ 下划线）。 */
export function parseCloze(front: string): {
  isCloze: boolean
  before: string
  after: string
} {
  const m = front.match(/_{3,}/)
  if (!m || m.index === undefined) return { isCloze: false, before: front, after: '' }
  return {
    isCloze: true,
    before: front.slice(0, m.index),
    after: front.slice(m.index + m[0].length),
  }
}

/** 用答案填回正面占位，得到完整句（背面上方的小灰句）。 */
export function filledSentence(front: string, back: string): string {
  return front.replace(/_{3,}/, back)
}
