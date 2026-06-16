import { create } from 'zustand'
import type { Content, Gesture, Progress, Settings } from '../types'
import { emptyProgress, emptySettings } from '../types'
import { buildIndex, type ContentIndex } from '../lib/content'
import { applyRating } from '../lib/srs'
import {
  dbGetSettings,
  dbSetSettings,
  dbSetProgress,
} from '../lib/db'
import { isConfigured, pullAll, pushProgress, testConnection } from '../lib/sync'

type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error'

interface Toast {
  id: number
  text: string
  tone: 'info' | 'ok' | 'error'
}

interface AppState {
  ready: boolean
  content: Content | null
  index: ContentIndex | null
  progress: Progress
  settings: Settings
  online: boolean
  sync: { status: SyncStatus; message: string }
  toast: Toast | null

  bootstrap: () => Promise<void>
  reviewCard: (cardId: string, gesture: Gesture) => void
  recordWrong: (questionId: string, myAnswer: string) => void
  resolveWrong: (questionId: string) => void
  deleteWrongs: (questionIds: string[]) => void
  toggleDeck: (deckId: string) => void
  saveSettings: (patch: Partial<Settings>) => Promise<void>
  testConn: () => Promise<boolean>
  syncNow: (silent?: boolean) => Promise<void>
  showToast: (text: string, tone?: Toast['tone']) => void
  dismissToast: () => void
}

let pushTimer: ReturnType<typeof setTimeout> | null = null
let toastSeq = 0

export const useStore = create<AppState>((set, get) => {
  // 进度落盘 + 防抖推送
  const persist = (progress: Progress) => {
    void dbSetProgress(progress)
    const { settings } = get()
    if (!isConfigured(settings)) return
    if (pushTimer) clearTimeout(pushTimer)
    pushTimer = setTimeout(() => {
      void get().syncNow(true)
    }, 4000)
  }

  return {
    ready: false,
    content: null,
    index: null,
    progress: emptyProgress(),
    settings: emptySettings(),
    online: false,
    sync: { status: 'idle', message: '' },
    toast: null,

    bootstrap: async () => {
      const settings = (await dbGetSettings()) ?? emptySettings()
      const { content, progress, online } = await pullAll(settings)
      set({
        settings,
        content,
        index: buildIndex(content),
        progress,
        online,
        ready: true,
        sync: { status: online ? 'ok' : 'idle', message: '' },
      })

      // 切后台/退出时防抖推送一次（visibilitychange=hidden）
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && isConfigured(get().settings)) {
            void get().syncNow(true)
          }
        })
      }
    },

    reviewCard: (cardId, gesture) => {
      const { progress } = get()
      const now = new Date()
      const { stored, rating } = applyRating(progress.cards[cardId], gesture, now)
      const next: Progress = {
        ...progress,
        cards: { ...progress.cards, [cardId]: stored },
        reviewLog: [
          ...progress.reviewLog,
          { cardId, rating, reviewedAt: now.toISOString() },
        ],
      }
      set({ progress: next })
      persist(next)
    },

    recordWrong: (questionId, myAnswer) => {
      const { progress } = get()
      const next: Progress = {
        ...progress,
        wrongAnswers: [
          { questionId, myAnswer, wrongAt: new Date().toISOString(), resolved: false },
          ...progress.wrongAnswers,
        ],
      }
      set({ progress: next })
      persist(next)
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

    testConn: async () => {
      const { settings } = get()
      return testConnection(settings)
    },

    syncNow: async (silent = false) => {
      const { settings, progress } = get()
      if (!isConfigured(settings)) {
        if (!silent) get().showToast('请先在设置中填写仓库与令牌', 'error')
        return
      }
      set({ sync: { status: 'syncing', message: '同步中…' } })
      try {
        const merged = await pushProgress(settings, progress)
        set({ progress: merged, online: true, sync: { status: 'ok', message: '' } })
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
