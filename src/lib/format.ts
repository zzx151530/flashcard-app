// 展示用助手：日期、问候语、连续天数、相对时间。
import type { ReviewLogEntry } from '../types'

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function dateLine(d = new Date()): string {
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 · ${WEEK[d.getDay()]}`
}

export function greeting(d = new Date()): string {
  const h = d.getHours()
  if (h < 6) return '凌晨好'
  if (h < 12) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

/** 本地日期键 YYYY-MM-DD（按本机时区） */
export function dayKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 连续复习天数：从今天（或昨天）向前数，复习日不断为止 */
export function streakDays(log: ReviewLogEntry[], now = new Date()): number {
  if (log.length === 0) return 0
  const days = new Set(log.map((e) => dayKey(new Date(e.reviewedAt))))
  const todayKey = dayKey(now)
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  // 今天没复习也算从昨天起的连续，便于隔夜查看
  let cursor = new Date(now)
  if (!days.has(todayKey)) {
    if (!days.has(dayKey(yesterday))) return 0
    cursor = yesterday
  }
  let n = 0
  while (days.has(dayKey(cursor))) {
    n++
    cursor.setDate(cursor.getDate() - 1)
  }
  return n
}

/** 今天复习了多少张（reviewLog 中今天的条数） */
export function reviewedToday(log: ReviewLogEntry[], now = new Date()): number {
  const k = dayKey(now)
  return log.filter((e) => dayKey(new Date(e.reviewedAt)) === k).length
}

/** 相对时间：刚刚 / N 分钟前 / N 小时前 / N 天前 / N 周前 */
export function relativeTime(iso: string, now = new Date()): string {
  const t = new Date(iso).getTime()
  const diff = Math.max(0, now.getTime() - t)
  const min = Math.floor(diff / 60000)
  if (min < 1) return '刚刚'
  if (min < 60) return `${min} 分钟前`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr} 小时前`
  const day = Math.floor(hr / 24)
  if (day < 7) return `${day} 天前`
  const wk = Math.floor(day / 7)
  if (wk < 5) return `${wk} 周前`
  const mo = Math.floor(day / 30)
  return `${mo} 个月前`
}

/** 上次同步时间展示：今天 HH:MM / 昨天 HH:MM / M 月 D 日 HH:MM */
export function syncTimeLabel(iso: string, now = new Date()): string {
  if (!iso) return '尚未同步'
  const d = new Date(iso)
  const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes(),
  ).padStart(2, '0')}`
  if (dayKey(d) === dayKey(now)) return `今天 ${hhmm}`
  const y = new Date(now)
  y.setDate(y.getDate() - 1)
  if (dayKey(d) === dayKey(y)) return `昨天 ${hhmm}`
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${hhmm}`
}
