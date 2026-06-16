// ============================================================
// 数据模型 —— 严格遵循《Part 2 实现说明书》第 5 节
// ============================================================

/** 题目类型（三选一） */
export type Question =
  | {
      id: string
      kpId: string
      type: 'mcq'
      stem: string
      options: string[]
      answer: number // 正确项下标
      explanation: string
    }
  | {
      id: string
      kpId: string
      type: 'cloze'
      stem: string
      answer: string[] // 可接受答案数组
      explanation: string
    }
  | {
      id: string
      kpId: string
      type: 'short'
      stem: string
      answer: string // 标准参考答案
      explanation: string
    }

export type QuestionType = Question['type']

/** 学习小卡 */
export interface Card {
  id: string
  /** 正面提示，可含 `___`（3+ 下划线）作为填空占位 */
  front: string
  /** 背面答案（用于填入占位、组成完整句） */
  back: string
  /** 解析/备注 */
  note?: string
}

export interface KnowledgePoint {
  id: string
  name: string
  cards: Card[]
  questions: Question[]
}

export interface Module {
  id: string
  name: string
  knowledgePoints: KnowledgePoint[]
}

/** 一个学科（牌组） */
export interface Deck {
  id: string
  name: string
  modules: Module[]
}

/** content.json（只读，Part 3 生成；此处为本地 mock） */
export interface Content {
  version: string
  decks: Deck[]
}

// ------------------------------------------------------------
// progress.json（读写，经 GitHub 同步）
// ------------------------------------------------------------

/** 直接镜像 ts-fsrs 的 Card 形状，due/last_review 序列化为 ISO 字符串 */
export interface StoredCard {
  due: string
  stability: number
  difficulty: number
  elapsed_days: number
  scheduled_days: number
  reps: number
  lapses: number
  state: number
  last_review: string | null
  /** ts-fsrs v4 新增字段（存在则保留，保证调度一致） */
  learning_steps?: number
}

export interface WrongAnswer {
  questionId: string
  myAnswer: string
  wrongAt: string
  resolved: boolean
}

export interface ReviewLogEntry {
  cardId: string
  rating: number
  reviewedAt: string
}

export interface Progress {
  cards: Record<string, StoredCard> // key = card.id
  wrongAnswers: WrongAnswer[]
  reviewLog: ReviewLogEntry[]
  lastSync: string
}

// ------------------------------------------------------------
// 本机设置（仅存 IndexedDB，绝不入库）
// ------------------------------------------------------------

export interface Settings {
  owner: string
  repo: string
  pat: string
  /** 关闭的学科 id（默认全部开启） */
  disabledDecks: string[]
}

export const emptyProgress = (): Progress => ({
  cards: {},
  wrongAnswers: [],
  reviewLog: [],
  lastSync: '',
})

export const emptySettings = (): Settings => ({
  owner: '',
  repo: '',
  pat: '',
  disabledDecks: [],
})

// 四向手势方向
export type Gesture = 'left' | 'down' | 'right' | 'up'
