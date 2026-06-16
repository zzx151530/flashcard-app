// ts-fsrs 封装：手势→Rating 映射、Card 序列化、应用一次评分、到期判断。
import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  type Card as FsrsCard,
  type Grade,
} from 'ts-fsrs'
import type { Gesture, StoredCard } from '../types'

const params = generatorParameters({
  request_retention: 0.9,
  enable_fuzz: true,
  enable_short_term: true,
})

export const scheduler = fsrs(params)

// 手势 → 评分：左=Again(1) · 下=Hard(2) · 右=Good(3) · 上=Easy(4)
export const GESTURE_RATING: Record<Gesture, Rating> = {
  left: Rating.Again,
  down: Rating.Hard,
  right: Rating.Good,
  up: Rating.Easy,
}

export function serialize(card: FsrsCard): StoredCard {
  const anyCard = card as unknown as { learning_steps?: number }
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
    ...(typeof anyCard.learning_steps === 'number'
      ? { learning_steps: anyCard.learning_steps }
      : {}),
  }
}

export function deserialize(s: StoredCard): FsrsCard {
  return {
    due: new Date(s.due),
    stability: s.stability,
    difficulty: s.difficulty,
    elapsed_days: s.elapsed_days,
    scheduled_days: s.scheduled_days,
    reps: s.reps,
    lapses: s.lapses,
    state: s.state,
    last_review: s.last_review ? new Date(s.last_review) : undefined,
    ...(s.learning_steps !== undefined ? { learning_steps: s.learning_steps } : {}),
  } as unknown as FsrsCard
}

export function newStoredCard(now = new Date()): StoredCard {
  return serialize(createEmptyCard(now))
}

/** 按 Rating 数值复习一张：取 StoredCard（无则 createEmptyCard）→ next → 新 StoredCard + rating */
export function applyRatingValue(
  stored: StoredCard | undefined,
  rating: number,
  now = new Date(),
): { stored: StoredCard; rating: number } {
  const card = stored ? deserialize(stored) : createEmptyCard(now)
  const { card: next } = scheduler.next(card, now, rating as Grade)
  return { stored: serialize(next), rating }
}

/** 按手势复习一张（手势→Rating 映射） */
export function applyRating(
  stored: StoredCard | undefined,
  gesture: Gesture,
  now = new Date(),
): { stored: StoredCard; rating: number } {
  return applyRatingValue(stored, GESTURE_RATING[gesture], now)
}

export function isDue(s: StoredCard, now = new Date()): boolean {
  return new Date(s.due).getTime() <= now.getTime()
}

/** 错题/二元评分：答对=Good，答错=Again（复用同一调度引擎）。 */
export function gradeStored(
  stored: StoredCard | undefined,
  correct: boolean,
  now = new Date(),
): StoredCard {
  return applyRating(stored, correct ? 'right' : 'left', now).stored
}
