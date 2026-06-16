import { describe, it, expect } from 'vitest'
import {
  dayKey,
  greeting,
  dateLine,
  streakDays,
  reviewedToday,
  relativeTime,
  syncTimeLabel,
} from './format'
import type { ReviewLogEntry } from '../types'

const log = (...isos: string[]): ReviewLogEntry[] =>
  isos.map((iso) => ({ cardId: 'c', rating: 3, reviewedAt: iso }))

describe('dayKey', () => {
  it('formats local Y-M-D zero-padded', () => {
    expect(dayKey(new Date(2026, 5, 6))).toBe('2026-06-06')
    expect(dayKey(new Date(2026, 11, 31))).toBe('2026-12-31')
  })
})

describe('greeting', () => {
  it('varies by hour', () => {
    const at = (h: number) => greeting(new Date(2026, 5, 16, h))
    expect(at(3)).toBe('凌晨好')
    expect(at(9)).toBe('早上好')
    expect(at(13)).toBe('中午好')
    expect(at(16)).toBe('下午好')
    expect(at(21)).toBe('晚上好')
  })
})

describe('dateLine', () => {
  it('includes month, day and weekday', () => {
    expect(dateLine(new Date(2026, 5, 16))).toContain('6 月 16 日')
    expect(dateLine(new Date(2026, 5, 16))).toContain('周')
  })
})

describe('streakDays', () => {
  const now = new Date(2026, 5, 16, 20)
  it('counts consecutive days including today', () => {
    expect(
      streakDays(log('2026-06-16T10:00', '2026-06-15T10:00', '2026-06-14T10:00'), now),
    ).toBe(3)
  })
  it('counts from yesterday when today has no reviews', () => {
    expect(streakDays(log('2026-06-15T10:00', '2026-06-14T10:00'), now)).toBe(2)
  })
  it('stops at a gap', () => {
    expect(streakDays(log('2026-06-16T10:00', '2026-06-14T10:00'), now)).toBe(1)
  })
  it('is 0 with no logs or only old logs', () => {
    expect(streakDays([], now)).toBe(0)
    expect(streakDays(log('2026-06-01T10:00'), now)).toBe(0)
  })
})

describe('reviewedToday', () => {
  it('counts entries on the current day', () => {
    const now = new Date(2026, 5, 16, 20)
    expect(reviewedToday(log('2026-06-16T08:00', '2026-06-16T09:00', '2026-06-15T10:00'), now)).toBe(2)
  })
})

describe('relativeTime', () => {
  const now = new Date('2026-06-16T12:00:00Z')
  it('buckets into 刚刚 / 分钟 / 小时 / 天 / 周', () => {
    expect(relativeTime('2026-06-16T11:59:40Z', now)).toBe('刚刚')
    expect(relativeTime('2026-06-16T11:55:00Z', now)).toBe('5 分钟前')
    expect(relativeTime('2026-06-16T10:00:00Z', now)).toBe('2 小时前')
    expect(relativeTime('2026-06-13T12:00:00Z', now)).toBe('3 天前')
    expect(relativeTime('2026-06-02T12:00:00Z', now)).toBe('2 周前')
  })
})

describe('syncTimeLabel', () => {
  const now = new Date(2026, 5, 16, 20)
  it('handles empty, today and yesterday', () => {
    expect(syncTimeLabel('', now)).toBe('尚未同步')
    expect(syncTimeLabel(new Date(2026, 5, 16, 9, 32).toISOString(), now)).toBe('今天 09:32')
    expect(syncTimeLabel(new Date(2026, 5, 15, 8, 5).toISOString(), now)).toBe('昨天 08:05')
  })
})
