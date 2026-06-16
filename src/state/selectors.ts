// 纯函数派生：学科统计、复习队列、错题分组、统计页数据。
import type { Progress, Settings, StoredCard, WrongAnswer } from '../types'
import type { CardMeta, ContentIndex, QuestionMeta } from '../lib/content'
import { isDue } from '../lib/srs'
import { dayKey, reviewedToday, streakDays } from '../lib/format'

export const NEW_BATCH = 10

export const isDeckEnabled = (s: Settings, deckId: string) =>
  !s.disabledDecks.includes(deckId)

function cardState(progress: Progress, id: string): StoredCard | undefined {
  return progress.cards[id]
}

export interface DeckStat {
  deckId: string
  name: string
  due: number
  fresh: number // 新卡
  enabled: boolean
}

export function deckStats(
  index: ContentIndex,
  progress: Progress,
  settings: Settings,
  now = new Date(),
): DeckStat[] {
  return index.content.decks.map((deck) => {
    let due = 0
    let fresh = 0
    for (const m of index.cards.filter((c) => c.deckId === deck.id)) {
      const st = cardState(progress, m.card.id)
      if (!st) fresh++
      else if (isDue(st, now)) due++
    }
    return {
      deckId: deck.id,
      name: deck.name,
      due,
      fresh,
      enabled: isDeckEnabled(settings, deck.id),
    }
  })
}

export interface HomeSummary {
  total: number
  fresh: number
  reviewedToday: number
  streak: number
}

export function homeSummary(
  stats: DeckStat[],
  progress: Progress,
  now = new Date(),
): HomeSummary {
  const enabled = stats.filter((s) => s.enabled)
  const due = enabled.reduce((a, s) => a + s.due, 0)
  const fresh = enabled.reduce((a, s) => a + s.fresh, 0)
  return {
    total: due + fresh,
    fresh,
    reviewedToday: reviewedToday(progress.reviewLog, now),
    streak: streakDays(progress.reviewLog, now),
  }
}

/** 复习队列：到期已学卡（按 due 升序）+ 一批新卡。scope='all' 或某 deckId。 */
export function buildReviewQueue(
  index: ContentIndex,
  progress: Progress,
  settings: Settings,
  scope: 'all' | string,
  now = new Date(),
): string[] {
  const inScope = (m: CardMeta) =>
    (scope === 'all' ? isDeckEnabled(settings, m.deckId) : m.deckId === scope)

  const pool = index.cards.filter(inScope)

  const due = pool
    .filter((m) => {
      const st = cardState(progress, m.card.id)
      return st && isDue(st, now)
    })
    .sort((a, a2) => {
      const da = new Date(progress.cards[a.card.id].due).getTime()
      const db = new Date(progress.cards[a2.card.id].due).getTime()
      return da - db
    })
    .map((m) => m.card.id)

  const fresh = pool
    .filter((m) => !cardState(progress, m.card.id))
    .slice(0, NEW_BATCH)
    .map((m) => m.card.id)

  return [...due, ...fresh]
}

/** 取下一批新卡（“再来一组新卡”用），排除已在队列里的。 */
export function nextNewCards(
  index: ContentIndex,
  progress: Progress,
  settings: Settings,
  scope: 'all' | string,
  exclude: Set<string>,
  n = NEW_BATCH,
): string[] {
  const inScope = (m: CardMeta) =>
    scope === 'all' ? isDeckEnabled(settings, m.deckId) : m.deckId === scope
  return index.cards
    .filter(inScope)
    .filter((m) => !progress.cards[m.card.id] && !exclude.has(m.card.id))
    .slice(0, n)
    .map((m) => m.card.id)
}

// ---------------- 错题 ----------------

export interface WrongGroup {
  questionId: string
  meta: QuestionMeta | undefined
  count: number
  latestAt: string
  myAnswer: string
  resolved: boolean
}

export function groupWrong(
  index: ContentIndex,
  progress: Progress,
): WrongGroup[] {
  const map = new Map<string, WrongAnswer[]>()
  for (const w of progress.wrongAnswers) {
    const arr = map.get(w.questionId) ?? []
    arr.push(w)
    map.set(w.questionId, arr)
  }
  const groups: WrongGroup[] = []
  for (const [questionId, arr] of map) {
    const sorted = [...arr].sort(
      (a, b) => +new Date(b.wrongAt) - +new Date(a.wrongAt),
    )
    groups.push({
      questionId,
      meta: index.questionById.get(questionId),
      count: arr.length,
      latestAt: sorted[0].wrongAt,
      myAnswer: sorted[0].myAnswer,
      resolved: arr.every((w) => w.resolved),
    })
  }
  // 最近的在前
  groups.sort((a, b) => +new Date(b.latestAt) - +new Date(a.latestAt))
  return groups
}

/** 未掌握错题数（Tab 角标用） */
export function unresolvedWrongCount(
  index: ContentIndex | null,
  progress: Progress,
): number {
  if (!index) return 0
  return groupWrong(index, progress).filter((g) => !g.resolved).length
}

// ---------------- 统计 ----------------

export interface DeckMastery {
  deckId: string
  name: string
  percent: number
}

export function deckMastery(
  index: ContentIndex,
  progress: Progress,
): DeckMastery[] {
  return index.content.decks.map((deck) => {
    const cards = index.cards.filter((c) => c.deckId === deck.id)
    if (cards.length === 0) return { deckId: deck.id, name: deck.name, percent: 0 }
    let score = 0
    for (const m of cards) {
      const st = progress.cards[m.card.id]
      if (!st) continue
      if (st.state === 2) score += 1 // Review
      else if (st.state === 1 || st.state === 3) score += 0.4 // Learning/Relearning
    }
    return {
      deckId: deck.id,
      name: deck.name,
      percent: Math.round((score / cards.length) * 100),
    }
  })
}

/** 近 N 次复习正确率（rating!=Again 视为记得） */
export function recentAccuracy(progress: Progress, n = 30): { percent: number; sample: number } {
  const recent = progress.reviewLog.slice(-n)
  if (recent.length === 0) return { percent: 0, sample: 0 }
  const correct = recent.filter((e) => e.rating > 1).length
  return { percent: Math.round((correct / recent.length) * 100), sample: recent.length }
}

/** 最近 weeks 周热力图：每天复习量 → 0..4 档。按列（周）排，每列 7 天。 */
export function heatmap(
  progress: Progress,
  weeks = 18,
  now = new Date(),
): { level: number; count: number; date: string }[] {
  const counts = new Map<string, number>()
  for (const e of progress.reviewLog) {
    const k = dayKey(new Date(e.reviewedAt))
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  // 对齐到本周周日，往前 weeks*7 天
  const end = new Date(now)
  end.setHours(0, 0, 0, 0)
  // 让最后一列包含今天：从今天往前 weeks*7-1 天
  const N = weeks * 7
  const cells: { level: number; count: number; date: string }[] = []
  const start = new Date(end)
  start.setDate(start.getDate() - (N - 1))
  // 让起点落在周日，使每列对齐星期
  start.setDate(start.getDate() - start.getDay())
  const cur = new Date(start)
  const totalCells = Math.ceil((end.getTime() - start.getTime()) / 86400000) + 1
  for (let i = 0; i < Math.max(N, totalCells); i++) {
    const k = dayKey(cur)
    const count = counts.get(k) ?? 0
    let level = 0
    if (count >= 1) level = 1
    if (count >= 4) level = 2
    if (count >= 8) level = 3
    if (count >= 14) level = 4
    cells.push({ level, count, date: k })
    cur.setDate(cur.getDate() + 1)
  }
  return cells
}

export function totalReviews(progress: Progress): number {
  return progress.reviewLog.length
}

/** 正确率走势：把近期复习等分为 points 段，各段记得率（0..100）。 */
export function accuracySpark(progress: Progress, points = 8): number[] {
  const log = progress.reviewLog.slice(-Math.max(points * 4, 24))
  if (log.length === 0) return []
  const n = Math.min(points, log.length)
  const size = Math.ceil(log.length / n)
  const out: number[] = []
  for (let i = 0; i < log.length; i += size) {
    const chunk = log.slice(i, i + size)
    const correct = chunk.filter((e) => e.rating > 1).length
    out.push(Math.round((correct / chunk.length) * 100))
  }
  return out
}

/** 正确率变化：后半段 - 前半段（百分点） */
export function accuracyDelta(progress: Progress, n = 30): number | null {
  const log = progress.reviewLog.slice(-n)
  if (log.length < 6) return null
  const mid = Math.floor(log.length / 2)
  const acc = (arr: typeof log) =>
    arr.length ? arr.filter((e) => e.rating > 1).length / arr.length : 0
  return Math.round((acc(log.slice(mid)) - acc(log.slice(0, mid))) * 100)
}
