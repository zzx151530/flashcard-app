import { describe, it, expect } from 'vitest'
import { newStoredCard, serialize, deserialize, applyRating, isDue, gradeStored, GESTURE_RATING } from './srs'
import { createEmptyCard } from 'ts-fsrs'
import type { Gesture } from '../types'

describe('serialize / deserialize', () => {
  it('round-trips a ts-fsrs card', () => {
    const card = createEmptyCard(new Date('2026-06-16T00:00:00Z'))
    const stored = serialize(card)
    expect(typeof stored.due).toBe('string')
    expect(stored.last_review).toBeNull()
    const back = deserialize(stored)
    expect(back.due.getTime()).toBe(card.due.getTime())
    expect(back.state).toBe(card.state)
    expect(back.reps).toBe(card.reps)
  })
})

describe('newStoredCard', () => {
  it('is a fresh New card with reps 0', () => {
    const s = newStoredCard(new Date('2026-06-16T00:00:00Z'))
    expect(s.reps).toBe(0)
    expect(s.state).toBe(0) // New
    expect(Number.isNaN(Date.parse(s.due))).toBe(false)
  })
})

describe('gesture → rating mapping', () => {
  it('left=1 down=2 right=3 up=4', () => {
    expect(GESTURE_RATING.left).toBe(1)
    expect(GESTURE_RATING.down).toBe(2)
    expect(GESTURE_RATING.right).toBe(3)
    expect(GESTURE_RATING.up).toBe(4)
  })
})

describe('applyRating', () => {
  const now = new Date('2026-06-16T12:00:00Z')

  it('on a new card: increments reps, advances state, schedules due in the future', () => {
    const { stored, rating } = applyRating(undefined, 'right', now)
    expect(rating).toBe(3)
    expect(stored.reps).toBe(1)
    expect(stored.state).not.toBe(0)
    expect(new Date(stored.due).getTime()).toBeGreaterThan(now.getTime())
    expect(stored.last_review).not.toBeNull()
  })

  it('Again (left) schedules sooner than Easy (up)', () => {
    const again = applyRating(undefined, 'left', now)
    const easy = applyRating(undefined, 'up', now)
    expect(new Date(again.stored.due).getTime()).toBeLessThan(
      new Date(easy.stored.due).getTime(),
    )
  })

  it('all four gestures return a valid future-dated card', () => {
    for (const g of ['left', 'down', 'right', 'up'] as Gesture[]) {
      const { stored } = applyRating(undefined, g, now)
      expect(new Date(stored.due).getTime()).toBeGreaterThanOrEqual(now.getTime())
    }
  })
})

describe('isDue', () => {
  it('true when due is in the past, false when in the future', () => {
    const now = new Date('2026-06-16T12:00:00Z')
    const past = { ...newStoredCard(now), due: '2026-06-15T12:00:00Z' }
    const future = { ...newStoredCard(now), due: '2026-06-17T12:00:00Z' }
    expect(isDue(past, now)).toBe(true)
    expect(isDue(future, now)).toBe(false)
  })
})

describe('gradeStored (错题/二元评分)', () => {
  const now = new Date('2026-06-16T12:00:00Z')
  it('correct = Good advances; incorrect = Again schedules sooner', () => {
    const good = gradeStored(undefined, true, now)
    const again = gradeStored(undefined, false, now)
    expect(good.reps).toBe(1)
    expect(new Date(good.due).getTime()).toBeGreaterThan(now.getTime())
    expect(new Date(again.due).getTime()).toBeLessThanOrEqual(new Date(good.due).getTime())
  })
})
