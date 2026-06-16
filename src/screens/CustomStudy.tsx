import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../state/store'
import {
  customCardQueue,
  customCount,
  type CustomFilter,
} from '../state/selectors'
import { ChevronLeft, AlertTriangle, Funnel } from '../components/Icons'

const STATES: { key: 'new' | 'learning' | 'review'; label: string }[] = [
  { key: 'new', label: '新卡' },
  { key: 'learning', label: '学习中' },
  { key: 'review', label: '复习' },
]

export default function CustomStudy() {
  const nav = useNavigate()
  const index = useStore((s) => s.index)!
  const progress = useStore((s) => s.progress)

  const [decks, setDecks] = useState<Set<string>>(new Set())
  const [modules, setModules] = useState<Set<string>>(new Set())
  const [states, setStates] = useState<Set<'new' | 'learning' | 'review'>>(new Set())
  const [leechOnly, setLeechOnly] = useState(false)

  // 可选模块：随所选学科收窄
  const availableModules = useMemo(() => {
    const list: { id: string; name: string; deckId: string }[] = []
    for (const d of index.content.decks) {
      if (decks.size && !decks.has(d.id)) continue
      for (const m of d.modules) list.push({ id: m.id, name: m.name, deckId: d.id })
    }
    return list
  }, [index, decks])

  const filter: CustomFilter = {
    decks: [...decks],
    modules: [...modules].filter((m) => availableModules.some((am) => am.id === m)),
    states: [...states],
    leechOnly,
  }
  const count = customCount(index, progress, filter)

  function toggle<T>(set: Set<T>, val: T, setter: (s: Set<T>) => void) {
    const n = new Set(set)
    if (n.has(val)) n.delete(val)
    else n.add(val)
    setter(n)
  }

  function start() {
    const queue = customCardQueue(index, progress, filter)
    if (queue.length === 0) return
    nav('/review', { state: { queue, title: '自定义学习' } })
  }

  return (
    <div className="flex h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden bg-bg">
      <div style={{ height: 'env(safe-area-inset-top)' }} />
      <div className="flex flex-shrink-0 items-center gap-2 px-4 pb-3 pt-2">
        <button onClick={() => nav(-1)} className="bg-transparent p-1 text-text2">
          <ChevronLeft size={22} />
        </button>
        <div className="flex items-center gap-2">
          <Funnel size={18} className="text-primary" />
          <span className="text-[18px] font-extrabold text-text1">自定义学习</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 pb-6 no-scrollbar">
        <Section title="学科">
          {index.content.decks.map((d) => (
            <Chip key={d.id} label={d.name} active={decks.has(d.id)} onClick={() => toggle(decks, d.id, setDecks)} />
          ))}
        </Section>

        <Section title="模块">
          {availableModules.map((m) => (
            <Chip key={m.id} label={m.name} active={modules.has(m.id)} onClick={() => toggle(modules, m.id, setModules)} />
          ))}
        </Section>

        <Section title="卡状态">
          {STATES.map((s) => (
            <Chip key={s.key} label={s.label} active={states.has(s.key)} onClick={() => toggle(states, s.key, setStates)} />
          ))}
        </Section>

        <Section title="其他">
          <button
            onClick={() => setLeechOnly((v) => !v)}
            className={`inline-flex items-center gap-[6px] rounded-full px-[14px] py-[7px] text-[13px] font-semibold ${
              leechOnly ? 'bg-hard/[0.18] text-[oklch(0.52_0.13_55)] dark:text-[oklch(0.80_0.13_62)]' : 'bg-surface2 text-text2'
            }`}
          >
            <AlertTriangle size={14} className="text-hard" />
            只看难点卡
          </button>
        </Section>

        <span className="text-[13px] text-text3">
          符合条件 <span className="font-bold text-text1">{count}</span> 张{decks.size + modules.size + states.size === 0 && !leechOnly ? '（未筛选=全部）' : ''}
        </span>
      </div>

      <div className="flex flex-shrink-0 border-t border-border bg-surface px-5 pb-[30px] pt-3">
        <button
          onClick={start}
          disabled={count === 0}
          className="h-[50px] w-full rounded-[13px] bg-primary-solid text-[16px] font-bold text-white shadow-cta disabled:opacity-50"
        >
          开始练习（{count}）
        </button>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-[10px]">
      <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-text3">{title}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-[14px] py-[7px] text-[13px] ${
        active ? 'bg-primary font-bold text-white dark:text-bg' : 'bg-surface2 font-semibold text-text2'
      }`}
    >
      {label}
    </button>
  )
}
