import { create } from 'zustand'
import type { Content, InboxItem, Progress, Settings, StoredCard } from '../types'
import { emptyProgress, emptySettings, WRONG_RESOLVE_STREAK } from '../types'
import { buildIndex, type ContentIndex } from '../lib/content'
import { applyRatingValue, gradeStored, newStoredCard } from '../lib/srs'
import { dbGetSettings, dbSetSettings, dbSetProgress, dbSetInbox } from '../lib/db'
import {
  isConfigured,
  pullAll,
  pushProgress,
  pushInbox,
  testConnection,
} from '../lib/sync'

type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error'

interface Toast {
  id: number
  text: string
  tone: 'info' | 'ok' | 'error'
}

interface UndoEntry {
  cardId: string
  prev: StoredCard | undefined
  logAt: string
}

interface AppState {
  ready: boolean
  content: Content | null
  index: ContentIndex | null
  progress: Progress
  settings: Settings
  inbox: InboxItem[]
  online: boolean
  sync: { status: SyncStatus; message: string }
  toast: Toast | null
  lastReview: UndoEntry | null

  bootstrap: () => Promise<void>
  reviewCard: (cardId: string, rating: number) => void
  undoReview: () => string | null
  clearUndo: () => void
  recordWrong: (questionId: string, myAnswer: string) => void
  gradeWrong: (questionId: string, correct: boolean) => boolean
  resolveWrong: (questionId: string) => void
  deleteWrongs: (questionIds: string[]) => void
  toggleDeck: (deckId: string) => void
  saveSettings: (patch: Partial<Settings>) => Promise<void>
  addInbox: (text: string) => void
  deleteInbox: (id: string) => void
  testConn: () => Promise<boolean>
  syncNow: (silent?: boolean) => Promise<void>
  showToast: (text: string, tone?: Toast['tone']) => void
  dismissToast: () => void
}

let pushTimer: ReturnType<typeof setTimeout> | null = null
let toastSeq = 0

function uid(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return 'id-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36)
  }
}

export const useStore = create<AppState>((set, get) => {
  const scheduleSync = () => {
    if (!isConfigured(get().settings)) return
    if (pushTimer) clearTimeout(pushTimer)
    pushTimer = setTimeout(() => void get().syncNow(true), 4000)
  }
  const persist = (progress: Progress) => {
    void dbSetProgress(progress)
    scheduleSync()
  }
  const persistInbox = (inbox: InboxItem[]) => {
    void dbSetInbox(inbox)
    scheduleSync()
  }

  return {
    ready: false,
    content: null,
    index: null,
    progress: emptyProgress(),
    settings: emptySettings(),
    inbox: [],
    online: false,
    sync: { status: 'idle', message: '' },
    toast: null,
    lastReview: null,

    bootstrap: async () => {
      const settings = (await dbGetSettings()) ?? emptySettings()
      const { content, progress, inbox, online } = await pullAll(settings)
      set({
        settings,
        content,
        index: buildIndex(content),
        progress,
        inbox,
        online,
        ready: true,
        lastReview: null,
        sync: { status: online ? 'ok' : 'idle', message: '' },
      })

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && isConfigured(get().settings)) {
            void get().syncNow(true)
          }
        })
      }
    },

    reviewCard: (cardId, ratingValue) => {
      const { progress } = get()
      const now = new Date()
      const prev = progress.cards[cardId]
      const { stored, rating } = applyRatingValue(prev, ratingValue, now)
      const reviewedAt = now.toISOString()
      const next: Progress = {
        ...progress,
        cards: { ...progress.cards, [cardId]: stored },
        reviewLog: [...progress.reviewLog, { cardId, rating, reviewedAt }],
      }
      set({ progress: next, lastReview: { cardId, prev, logAt: reviewedAt } })
      persist(next)
    },

    // 撤销上一步评分：还原该卡并移除该条 log，返回被还原的 cardId。
    undoReview: () => {
      const { progress, lastReview } = get()
      if (!lastReview) return null
      const cards = { ...progress.cards }
      if (lastReview.prev) cards[lastReview.cardId] = lastReview.prev
      else delete cards[lastReview.cardId]
      const reviewLog = progress.reviewLog.filter(
        (e) => !(e.cardId === lastReview.cardId && e.reviewedAt === lastReview.logAt),
      )
      const next: Progress = { ...progress, cards, reviewLog }
      set({ progress: next, lastReview: null })
      persist(next)
      return lastReview.cardId
    },

    clearUndo: () => set({ lastReview: null }),

    recordWrong: (questionId, myAnswer) => {
      const { progress } = get()
      const now = new Date()
      const next: Progress = {
        ...progress,
        wrongAnswers: [
          {
            questionId,
            myAnswer,
            wrongAt: now.toISOString(),
            resolved: false,
            srs: newStoredCard(now),
            correctStreak: 0,
          },
          ...progress.wrongAnswers,
        ],
      }
      set({ progress: next })
      persist(next)
    },

    // 错题复习评分：答对→Good+streak，答错→Again+streak归零；达阈值自动 resolved。
    gradeWrong: (questionId, correct) => {
      const { progress } = get()
      const now = new Date()
      let resolvedNow = false
      const wrongAnswers = progress.wrongAnswers.map((w) => {
        if (w.questionId !== questionId) return w
        const srs = gradeStored(w.srs, correct, now)
        const streak = correct ? (w.correctStreak ?? 0) + 1 : 0
        const resolved = w.resolved || streak >= WRONG_RESOLVE_STREAK
        if (resolved && !w.resolved) resolvedNow = true
        return { ...w, srs, correctStreak: streak, resolved }
      })
      const next: Progress = { ...progress, wrongAnswers }
      set({ progress: next })
      persist(next)
      return resolvedNow
    },

    resolveWrong: (questionId) => {
      const { progress } = get()
      const next: Progress = {
        ...progress,
        wrongAnswers: progress.wrongAnswers.map((w) =>
          w.questionId === questionId ? { ...w, resolved: true } : w,
        ),
      }
      set({ progress: next })
      persist(next)
    },

    deleteWrongs: (questionIds) => {
      const ids = new Set(questionIds)
      const { progress } = get()
      const next: Progress = {
        ...progress,
        wrongAnswers: progress.wrongAnswers.filter((w) => !ids.has(w.questionId)),
      }
      set({ progress: next })
      persist(next)
    },

    toggleDeck: (deckId) => {
      const { settings } = get()
      const disabled = settings.disabledDecks.includes(deckId)
        ? settings.disabledDecks.filter((d) => d !== deckId)
        : [...settings.disabledDecks, deckId]
      const next = { ...settings, disabledDecks: disabled }
      set({ settings: next })
      void dbSetSettings(next)
    },

    saveSettings: async (patch) => {
      const next = { ...get().settings, ...patch }
      set({ settings: next })
      await dbSetSettings(next)
    },

    addInbox: (text) => {
      const t = text.trim()
      if (!t) return
      const item: InboxItem = { id: uid(), text: t, createdAt: new Date().toISOString() }
      const inbox = [item, ...get().inbox]
      set({ inbox })
      persistInbox(inbox)
    },

    deleteInbox: (id) => {
      const inbox = get().inbox.filter((i) => i.id !== id)
      set({ inbox })
      persistInbox(inbox)
    },

    testConn: async () => testConnection(get().settings),

    syncNow: async (silent = false) => {
      const { settings, progress, inbox } = get()
      if (!isConfigured(settings)) {
        if (!silent) get().showToast('请先在设置中填写仓库与令牌', 'error')
        return
      }
      set({ sync: { status: 'syncing', message: '同步中…' } })
      try {
        const mergedProgress = await pushProgress(settings, progress)
        const mergedInbox = await pushInbox(settings, inbox)
        set({
          progress: mergedProgress,
          inbox: mergedInbox,
          online: true,
          sync: { status: 'ok', message: '' },
        })
        if (!silent) get().showToast('已同步到 GitHub', 'ok')
      } catch (e) {
        const msg = e instanceof Error ? e.message : '同步失败'
        set({ sync: { status: 'error', message: msg }, online: false })
        if (!silent) get().showToast(msg, 'error')
      }
    },

    showToast: (text, tone = 'info') => {
      const id = ++toastSeq
      set({ toast: { id, text, tone } })
      setTimeout(() => {
        if (get().toast?.id === id) set({ toast: null })
      }, 2600)
    },

    dismissToast: () => set({ toast: null }),
  }
})
