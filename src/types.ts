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

/** 图像遮挡矩形（百分比 0–100，相对图片宽高） */
export interface Mask {
  x: number
  y: number
  w: number
  h: number
}

/** 学习小卡 */
export interface Card {
  id: string
  /** 正面提示，可含 `___`（3+ 下划线）作为填空占位 */
  front: string
  /** 背面答案（用于填入占位、组成完整句） */
  back: string
  /** 解析/备注 */
  note?: string
  // ---- 增补可选字段（全部向后兼容，Part 3 生成侧产出） ----
  /** 例句（双向卡共享同一知识点） */
  example?: string
  /** “写出来”模式比对答案；缺省回退普通翻面卡 */
  answerKey?: string
  /** 代码语言，如 'python' */
  lang?: string
  /** 可在浏览器内用 Pyodide 运行（仅纯 Python） */
  runnable?: boolean
  /** 可运行代码（runnable 时执行此段，缺省回退 back） */
  code?: string
  /** 卡面/解析渲染格式；缺省纯文本 */
  format?: 'markdown' | 'text'
  /** 图像遮挡卡：图片地址或 base64 data URL */
  image?: string
  /** 图像遮挡卡：遮挡矩形数组 */
  masks?: Mask[]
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
  /** 错题间隔重复调度（复用 StoredCard 形状）；缺省视为立即到期 */
  srs?: StoredCard
  /** 连续答对次数，达阈值自动 resolved */
  correctStreak?: number
}

/** 速记收集箱条目（同步到私有仓库 inbox.json） */
export interface InboxItem {
  id: string
  text: string
  createdAt: string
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
  /** 全局“写出来”作答模式：开启后有 answerKey 的卡先输入再比对 */
  writeMode?: boolean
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
  writeMode: false,
})

// 四向手势方向
export type Gesture = 'left' | 'down' | 'right' | 'up'

// 增补功能阈值常量
export const LEECH_THRESHOLD = 8 // lapses 达此值标记难点卡
export const WRONG_RESOLVE_STREAK = 2 // 错题连续答对自动掌握
