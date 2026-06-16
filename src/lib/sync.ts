// 同步编排：拉取 content/progress、推送 progress（含浅合并冲突处理）、本地内容回退。
import type { Content, InboxItem, Progress, Settings, StoredCard, WrongAnswer } from '../types'
import { emptyProgress } from '../types'
import { readJson, writeJson } from './github'
import {
  dbGetContent,
  dbSetContent,
  dbSetContentSha,
  dbGetProgress,
  dbSetProgress,
  dbGetProgressSha,
  dbSetProgressSha,
  dbGetInbox,
  dbSetInbox,
  dbGetInboxSha,
  dbSetInboxSha,
} from './db'

const CONTENT_PATH = 'content.json'
const PROGRESS_PATH = 'progress.json'
const INBOX_PATH = 'inbox.json'

export const isConfigured = (s: Settings) => !!(s.owner && s.repo && s.pat)

/** 读取打包内置的本地 content.json（离线/未配置时回退） */
export async function fetchLocalContent(): Promise<Content> {
  const url = import.meta.env.BASE_URL + 'content.json'
  const r = await fetch(url, { cache: 'no-store' })
  if (!r.ok) throw new Error('本地 content.json 加载失败')
  return (await r.json()) as Content
}

/** 启动拉取：内容 + 进度 + 收集箱。优先 GitHub，失败回退本地缓存。 */
export async function pullAll(
  s: Settings,
): Promise<{ content: Content; progress: Progress; inbox: InboxItem[]; online: boolean }> {
  let content: Content | undefined
  let progress: Progress | undefined
  let inbox: InboxItem[] | undefined
  let online = false

  if (isConfigured(s)) {
    try {
      const c = await readJson<Content>(s.pat, s.owner, s.repo, CONTENT_PATH)
      if (c.data) {
        content = c.data
        await dbSetContent(content)
        if (c.sha) await dbSetContentSha(c.sha)
      }
      const p = await readJson<Progress>(s.pat, s.owner, s.repo, PROGRESS_PATH)
      progress = p.data ?? emptyProgress()
      await dbSetProgressSha(p.sha)
      const ib = await readJson<InboxItem[]>(s.pat, s.owner, s.repo, INBOX_PATH)
      inbox = ib.data ?? []
      await dbSetInboxSha(ib.sha)
      online = true
    } catch {
      online = false
    }
  }

  // 内容回退：idb 缓存 → 打包内置
  if (!content) {
    content = (await dbGetContent()) ?? (await fetchLocalContent())
    await dbSetContent(content)
  }
  // 进度回退：idb 工作副本 → 空
  if (!progress) {
    progress = (await dbGetProgress()) ?? emptyProgress()
  }
  if (!inbox) {
    inbox = (await dbGetInbox()) ?? []
  }
  await dbSetProgress(progress)
  await dbSetInbox(inbox)

  return { content, progress, inbox, online }
}

/** 卡片进度取较新的 last_review */
function newerCard(a: StoredCard, b: StoredCard): StoredCard {
  const ta = a.last_review ? new Date(a.last_review).getTime() : -1
  const tb = b.last_review ? new Date(b.last_review).getTime() : -1
  if (ta !== tb) return ta > tb ? a : b
  return a.reps >= b.reps ? a : b
}

/** 浅合并：进度取较新的 last_review，错题按 questionId 去重（取最近一次），reviewLog 去重并集。 */
export function mergeProgress(local: Progress, remote: Progress): Progress {
  // cards
  const cards: Record<string, StoredCard> = { ...remote.cards }
  for (const [id, lc] of Object.entries(local.cards)) {
    cards[id] = cards[id] ? newerCard(lc, cards[id]) : lc
  }

  // wrongAnswers：按 questionId 取 wrongAt 最新
  const byQ = new Map<string, WrongAnswer>()
  for (const w of [...remote.wrongAnswers, ...local.wrongAnswers]) {
    const prev = byQ.get(w.questionId)
    if (!prev || new Date(w.wrongAt) > new Date(prev.wrongAt)) byQ.set(w.questionId, w)
  }

  // reviewLog：按 cardId+reviewedAt 去重
  const seen = new Set<string>()
  const reviewLog = [...remote.reviewLog, ...local.reviewLog].filter((e) => {
    const k = e.cardId + '|' + e.reviewedAt
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
  reviewLog.sort((a, b) => +new Date(a.reviewedAt) - +new Date(b.reviewedAt))

  const lastSync =
    new Date(local.lastSync || 0) > new Date(remote.lastSync || 0)
      ? local.lastSync
      : remote.lastSync

  return { cards, wrongAnswers: [...byQ.values()], reviewLog, lastSync }
}

/** 推送进度：先 GET 远端最新；若远端更新则浅合并；写回并更新 lastSync。返回合并后的进度。 */
export async function pushProgress(s: Settings, local: Progress): Promise<Progress> {
  if (!isConfigured(s)) throw new Error('未配置 GitHub 仓库与令牌')

  const remote = await readJson<Progress>(s.pat, s.owner, s.repo, PROGRESS_PATH)
  let merged = local
  if (
    remote.data &&
    new Date(remote.data.lastSync || 0) > new Date(local.lastSync || 0)
  ) {
    merged = mergeProgress(local, remote.data)
  }
  merged = { ...merged, lastSync: new Date().toISOString() }

  const sha = remote.sha ?? (await dbGetProgressSha())
  const newSha = await writeJson(
    s.pat,
    s.owner,
    s.repo,
    PROGRESS_PATH,
    merged,
    sha,
  )
  await dbSetProgressSha(newSha)
  await dbSetProgress(merged)
  return merged
}

/** 收集箱合并：按 id 去重并集，按 createdAt 升序。 */
export function mergeInbox(local: InboxItem[], remote: InboxItem[]): InboxItem[] {
  const byId = new Map<string, InboxItem>()
  for (const it of [...remote, ...local]) byId.set(it.id, it)
  return [...byId.values()].sort(
    (a, b) => +new Date(a.createdAt) - +new Date(b.createdAt),
  )
}

/** 推送收集箱：GET 最新 → 合并 → 写回。返回合并结果。 */
export async function pushInbox(s: Settings, local: InboxItem[]): Promise<InboxItem[]> {
  if (!isConfigured(s)) throw new Error('未配置 GitHub 仓库与令牌')
  const remote = await readJson<InboxItem[]>(s.pat, s.owner, s.repo, INBOX_PATH)
  const merged = remote.data ? mergeInbox(local, remote.data) : local
  const sha = remote.sha ?? (await dbGetInboxSha())
  const newSha = await writeJson(s.pat, s.owner, s.repo, INBOX_PATH, merged, sha)
  await dbSetInboxSha(newSha)
  await dbSetInbox(merged)
  return merged
}

/** 测试连接：试读一次 content.json */
export async function testConnection(s: Settings): Promise<boolean> {
  const r = await readJson<Content>(s.pat, s.owner, s.repo, CONTENT_PATH)
  return r.data !== null
}
