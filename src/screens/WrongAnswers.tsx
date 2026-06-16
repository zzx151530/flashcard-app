import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../state/store'
import AppFrame from '../components/AppFrame'
import { TONE } from '../components/tone'
import { deckVisual, CheckSquare, Check, Trash, CheckCircle } from '../components/Icons'
import { stemSummary } from '../lib/grading'
import { relativeTime } from '../lib/format'
import { groupWrong, dueWrongQueue, type WrongGroup } from '../state/selectors'
import { Refresh } from '../components/Icons'

export default function WrongAnswers() {
  const nav = useNavigate()
  const index = useStore((s) => s.index)!
  const progress = useStore((s) => s.progress)
  const resolveWrong = useStore((s) => s.resolveWrong)
  const deleteWrongs = useStore((s) => s.deleteWrongs)

  const all = useMemo(
    () => groupWrong(index, progress).filter((g) => !g.resolved),
    [index, progress],
  )
  const dueCount = useMemo(
    () => dueWrongQueue(index, progress).length,
    [index, progress],
  )

  const [filter, setFilter] = useState<'all' | string>('all')
  const [batch, setBatch] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())

  // 各学科未掌握数
  const deckCounts = useMemo(() => {
    const m = new Map<string, number>()
    for (const g of all) {
      const id = g.meta?.deckId
      if (id) m.set(id, (m.get(id) ?? 0) + 1)
    }
    return m
  }, [all])

  const shown = filter === 'all' ? all : all.filter((g) => g.meta?.deckId === filter)

  function toggleSel(id: string) {
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  function exitBatch() {
    setBatch(false)
    setSelected(new Set())
  }

  function delSelected() {
    if (selected.size === 0) return
    deleteWrongs([...selected])
    exitBatch()
  }

  const wrongCount = all.length

  if (wrongCount === 0) return <EmptyWrong />

  return (
    <AppFrame tabs wrongCount={wrongCount}>
      {/* 头部 */}
      <div className="flex flex-col gap-[14px] px-5 pb-[14px] pt-1">
        {batch ? (
          <div className="flex items-center justify-between">
            <button
              onClick={exitBatch}
              className="bg-transparent py-1 text-[15px] font-semibold text-text2"
            >
              取消
            </button>
            <span className="text-[16px] font-extrabold text-text1">
              已选 {selected.size} 项
            </span>
            <button
              onClick={() =>
                setSelected(new Set(shown.map((g) => g.questionId)))
              }
              className="bg-transparent py-1 text-[15px] font-bold text-primary"
            >
              全选
            </button>
          </div>
        ) : (
          <div className="flex items-end justify-between">
            <div className="flex items-baseline gap-[9px]">
              <span className="text-[26px] font-extrabold -tracking-[0.02em] text-text1">
                错题集
              </span>
              <span className="text-[14px] font-bold text-text3">
                {wrongCount} 题
              </span>
            </div>
            <button
              onClick={() => setBatch(true)}
              className="inline-flex items-center gap-[6px] rounded-[10px] bg-surface2 px-3 py-2 text-text2"
            >
              <CheckSquare size={15} className="text-text2" />
              <span className="text-[13px] font-bold">批量管理</span>
            </button>
          </div>
        )}

        {!batch && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            <Chip
              label={`全部 ${all.length}`}
              active={filter === 'all'}
              onClick={() => setFilter('all')}
            />
            {index.content.decks
              .filter((d) => (deckCounts.get(d.id) ?? 0) > 0)
              .map((d) => (
                <Chip
                  key={d.id}
                  label={`${d.name} ${deckCounts.get(d.id)}`}
                  active={filter === d.id}
                  onClick={() => setFilter(d.id)}
                />
              ))}
          </div>
        )}
      </div>

      {/* 复习错题入口 */}
      {!batch && dueCount > 0 && (
        <div className="px-4 pb-2">
          <button
            onClick={() => nav('/wrong-review')}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary/10 py-3 text-[14px] font-bold text-primary-ink"
          >
            <Refresh size={16} className="text-primary-ink" />
            复习错题（{dueCount}）
          </button>
        </div>
      )}

      {/* 列表 */}
      <div className="flex flex-col gap-2 px-4 pb-2">
        {shown.map((g) => (
          <Row
            key={g.questionId}
            g={g}
            batch={batch}
            selected={selected.has(g.questionId)}
            onOpen={() => nav(`/wrong/${encodeURIComponent(g.questionId)}`)}
            onToggle={() => toggleSel(g.questionId)}
            onResolve={() => resolveWrong(g.questionId)}
          />
        ))}
      </div>

      <div className="flex-1" />

      {batch && (
        <div className="flex flex-shrink-0 gap-3 border-t border-border bg-surface px-5 pb-[30px] pt-3">
          <button
            onClick={delSelected}
            disabled={selected.size === 0}
            className="flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[13px] bg-again text-[16px] font-bold text-white shadow-[0_4px_12px_oklch(0.605_0.205_27_/_0.28)] disabled:opacity-40"
          >
            <Trash size={18} className="text-white" />
            删除选中（{selected.size}）
          </button>
        </div>
      )}
    </AppFrame>
  )
}

function Chip({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-shrink-0 rounded-full px-[14px] py-[7px] text-[13px] ${
        active
          ? 'bg-primary font-bold text-white dark:text-bg'
          : 'bg-surface2 font-semibold text-text2'
      }`}
    >
      {label}
    </button>
  )
}

function Row({
  g,
  batch,
  selected,
  onOpen,
  onToggle,
  onResolve,
}: {
  g: WrongGroup
  batch: boolean
  selected: boolean
  onOpen: () => void
  onToggle: () => void
  onResolve: () => void
}) {
  const idx = g.meta
    ? g.meta.deck.id
    : ''
  const visual = deckVisual(idx, 0)
  const tone = TONE[visual.tone]
  const Icon = visual.Icon
  const title = g.meta ? stemSummary(g.meta.question) : '（题目已移除）'
  const deckName = g.meta?.deckName ?? '未知'

  const inner = (
    <>
      {batch ? (
        <div
          className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full ${
            selected
              ? 'bg-primary'
              : 'border-2 border-[oklch(0.86_0.006_260)] dark:border-border'
          }`}
        >
          {selected && <Check size={14} className="text-white" strokeWidth={3} />}
        </div>
      ) : (
        <div
          className={`flex h-[38px] w-[38px] flex-shrink-0 items-center justify-center rounded-[11px] ${tone.box}`}
        >
          <Icon size={19} className={tone.icon} strokeWidth={2} />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[15px] font-semibold text-text1">
          {title}
        </span>
        <div className="flex items-center gap-2">
          <span className={`text-[11px] font-semibold ${tone.text}`}>
            {deckName}
          </span>
          <span className="text-[11px] text-text3">
            · {relativeTime(g.latestAt)}
            {!batch && ` · 错 ${g.count} 次`}
          </span>
        </div>
      </div>
      {!batch && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onResolve()
          }}
          className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-[1.5px] border-border"
          aria-label="标记已掌握"
        >
          <Check size={15} className="text-text3" strokeWidth={2.6} />
        </button>
      )}
    </>
  )

  if (batch) {
    return (
      <div
        onClick={onToggle}
        className={`flex w-full cursor-pointer items-center gap-3 rounded-lg p-[12px_13px] ${
          selected
            ? 'border-[1.5px] border-primary bg-primary/[0.06]'
            : 'border border-border bg-surface'
        }`}
      >
        {inner}
      </div>
    )
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpen()}
      className="flex w-full cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface p-[12px_13px] text-left transition-shadow hover:shadow-raise"
    >
      {inner}
    </div>
  )
}

function EmptyWrong() {
  const nav = useNavigate()
  return (
    <AppFrame tabs wrongCount={0}>
      <div className="px-5 pb-[14px] pt-1">
        <span className="text-[26px] font-extrabold -tracking-[0.02em] text-text1">
          错题集
        </span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-[18px] px-10 pb-[60px]">
        <div className="flex h-[84px] w-[84px] items-center justify-center rounded-full bg-good/[0.12] dark:bg-good/[0.18]">
          <CheckCircle size={40} className="text-good" />
        </div>
        <span className="text-[19px] font-extrabold text-text1">还没有错题</span>
        <button
          onClick={() => nav('/quiz')}
          className="mt-[6px] inline-flex h-[46px] items-center rounded-[13px] bg-primary-solid px-[22px] text-[15px] font-bold text-white shadow-cta"
        >
          去刷题
        </button>
      </div>
    </AppFrame>
  )
}
