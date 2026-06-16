// IndexedDB 封装（idb）—— 存令牌设置、内容缓存、进度工作副本，保证离线可用。
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Content, InboxItem, Progress, Settings } from '../types'

interface EchoDB extends DBSchema {
  kv: {
    key: string
    value: unknown
  }
}

const DB_NAME = 'echo-db'
const VERSION = 1

let dbp: Promise<IDBPDatabase<EchoDB>> | null = null

function db() {
  if (!dbp) {
    dbp = openDB<EchoDB>(DB_NAME, VERSION, {
      upgrade(d) {
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv')
      },
    })
  }
  return dbp
}

async function get<T>(key: string): Promise<T | undefined> {
  return (await (await db()).get('kv', key)) as T | undefined
}

async function set(key: string, value: unknown): Promise<void> {
  await (await db()).put('kv', value, key)
}

// ---- 具体存取 ----

export const dbGetSettings = () => get<Settings>('settings')
export const dbSetSettings = (s: Settings) => set('settings', s)

export const dbGetContent = () => get<Content>('content')
export const dbSetContent = (c: Content) => set('content', c)
export const dbGetContentSha = () => get<string>('contentSha')
export const dbSetContentSha = (sha: string) => set('contentSha', sha)

export const dbGetProgress = () => get<Progress>('progress')
export const dbSetProgress = (p: Progress) => set('progress', p)
export const dbGetProgressSha = () => get<string | undefined>('progressSha')
export const dbSetProgressSha = (sha: string | undefined) => set('progressSha', sha)

export const dbGetInbox = () => get<InboxItem[]>('inbox')
export const dbSetInbox = (i: InboxItem[]) => set('inbox', i)
export const dbGetInboxSha = () => get<string | undefined>('inboxSha')
export const dbSetInboxSha = (sha: string | undefined) => set('inboxSha', sha)
