import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from 'framer-motion'
import { Rating } from 'ts-fsrs'
import { useStore } from '../state/store'
import { type CardMeta } from '../lib/content'
import { buildReviewQueue, nextNewCards, cardLeech } from '../state/selectors'
import { X, Plus, Check, Undo, AlertTriangle, Refresh } from '../components/Icons'
import SpeakButton from '../components/SpeakButton'
import RichText from '../components/RichText'
import CodeRunner from '../components/CodeRunner'
import ImageOcclusion from '../components/ImageOcclusion'

const THRESH = 110
const isEnglish = (m: CardMeta) => m.deckId.startsWith('english')

// 左滑 = 我已经会了（Easy，推远）；右滑 = 需要安排复习（Good，进入 FSRS 调度）
const RATING_LEFT = Rating.Easy
const RATING_RIGHT = Rating.Good

export default function Review() {
  const nav = useNavigate()
  const loc = useLocation()
  const st = loc.state as { scope?: string; queue?: string[]; title?: string } | null
  const scope: string = st?.scope ?? 'all'
  const customQueue = st?.queue
  const isCustom = Array.isArray(customQueue)

  const index = useStore((s) => s.index)!
  const settings = useStore((s) => s.settings)
  const progress = useStore((s) => s.progress)
  const reviewCard = useStore((s) => s.reviewCard)
  const undoReview = useStore((s) => s.undoReview)
  const clearUndo = useStore((s) => s.clearUndo)
  const lastReview = useStore((s) => s.lastReview)

  const [queue, setQueue] = useState<string[]>(() =>
    isCustom
      ? customQueue!
      : buildReviewQueue(index, useStore.getState().progress, settings, scope),
  )
  const [pos, setPos] = useState(0)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    clearUndo()
  }, [clearUndo])

  const x = useMotionValue(0)
  const cardOpacity = useMotionValue(1)
  const rotate = useTransform(x, (v) => v * 0.035)
  const [dx, setDx] = useState(0)
  const op = (dir: 'left' | 'right') => {
    const mag = dir === 'right' ? dx : -dx
    return mag > 0 ? Math.min(mag / THRESH, 1) * 0.9 : 0
  }

  const total = queue.length
  const remaining = total - pos
  const pct = total > 0 ? Math.round((pos / total) * 100) : 0
  const done = pos >= total

  const meta = !done ? index.cardById.get(queue[pos]) : undefined
  const card = meta?.card
  const isImage = !!(card?.image && card.masks?.length)
  const leech = !!card && cardLeech(progress, card.id)
  const md = card?.format === 'markdown'

  function reset() {
    x.set(0)
    cardOpacity.set(1)
    setDx(0)
    setRevealed(false)
  }

  function advance() {
    reset()
    setPos((p) => p + 1)
  }

  async function commit(dir: 'left' | 'right') {
    if (!card) return
    const tx = dir === 'left' ? -640 : 640
    await Promise.all([
      animate(x, tx, { duration: 0.26, ease: 'easeIn' }),
      animate(cardOpacity, 0, { duration: 0.26 }),
    ])
    reviewCard(card.id, dir === 'left' ? RATING_LEFT : RATING_RIGHT)
    advance()
  }

  function onDragMove(_: unknown, info: PanInfo) {
    setDx(info.offset.x)
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    const off = info.offset.x
    if (Math.abs(off) >= THRESH) {
      void commit(off > 0 ? 'right' : 'left')
    } else {
      setDx(0)
      animate(x, 0, { type: 'spring', stiffness: 500, damping: 34 })
    }
  }

  function onUndo() {
    if (!lastReview) return
    undoReview()
    reset()
    setPos((p) => Math.max(0, p - 1))
  }

  function moreNew() {
    const extra = nextNewCards(index, useStore.getState().progress, settings, scope, new Set(queue))
    if (extra.length === 0) return
    setQueue((q) => [...q, ...extra])
  }

  const canUndo = !!lastReview && pos > 0 && !done

  return (
    <div className="flex h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden bg-bg">
      <div style={{ height: 'env(safe-area-inset-top)' }} />

      {/* 顶部 */}
      <div className="flex flex-shrink-0 flex-col gap-3 px-5 pb-[14px] pt-[10px]">
        <div className="flex items-center justify-between">
          <button onClick={() => nav('/')} className="bg-transparent text-text2">
            <X size={22} />
          </button>
          <div className="flex items-center gap-3">
            {canUndo && (
              <button
                onClick={onUndo}
                className="inline-flex items-center gap-1 rounded-full bg-surface2 px-3 py-1 text-[12px] font-bold text-text2"
              >
                <Undo size={14} className="text-text2" />
                撤销
              </button>
            )}
            <span className="text-[13px] font-bold text-text2">
              本轮剩余 <span className="text-text1">{Math.max(0, remaining)}</span>
            </span>
          </div>
        </div>
        <div className="h-[5px] overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${done ? 100 : pct}%` }}
          />
        </div>
      </div>

      {/* 卡片舞台 */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-[30px]">
        {done ? (
          <Completion onMore={moreNew} onHome={() => nav('/')} showMore={!isCustom} />
        ) : (
          <>
            <div className="pointer-events-none absolute h-[440px] w-[300px] translate-y-[26px] scale-[0.92] rounded-xl border border-border bg-surface shadow-soft" />
            <div className="pointer-events-none absolute h-[444px] w-[312px] translate-y-[13px] scale-[0.96] rounded-xl border border-border bg-surface shadow-soft" />

            <motion.div
              key={queue[pos]}
              className="relative h-[458px] w-[324px] max-w-full cursor-grab active:cursor-grabbing"
              style={{ x, rotate, opacity: cardOpacity, touchAction: 'pan-y' }}
              drag="x"
              dragMomentum={false}
              dragElastic={0.5}
              onDrag={onDragMove}
              onDragEnd={onDragEnd}
              onTap={() => {
                if (isImage) setRevealed((r) => !r)
              }}
            >
              <div className="flex h-full w-full flex-col rounded-xl border border-border bg-surface p-[22px] shadow-float">
                <div className="flex items-start justify-between gap-2">
                  <CardTag tag={meta!.tag} leech={leech} />
                </div>

                {/* 知识点内容（纵向可滚动） */}
                <div className="mt-3 flex-1 overflow-y-auto no-scrollbar">
                  <div className="text-[21px] font-bold leading-[1.45] -tracking-[0.01em] text-text1">
                    {card!.front}
                  </div>

                  {card!.back && (
                    <div className="mt-3 text-[19px] font-extrabold leading-[1.4] -tracking-[0.01em] text-primary">
                      {card!.back}
                    </div>
                  )}

                  {card!.example && (
                    <div className="mt-2 flex items-start gap-2">
                      <span className="text-[14px] italic leading-[1.5] text-text2">
                        {card!.example}
                      </span>
                      {isEnglish(meta!) && <SpeakButton text={card!.example} size={16} />}
                    </div>
                  )}

                  {card!.note && (
                    <RichText
                      text={card!.note}
                      markdown={md}
                      className="mt-3 text-[15px] leading-[1.65] text-text2"
                    />
                  )}

                  {card!.lang === 'python' && card!.runnable && (
                    <div className="mt-3">
                      <CodeRunner code={card!.code || card!.back} />
                    </div>
                  )}

                  {isImage && (
                    <div className="mt-3">
                      <ImageOcclusion image={card!.image!} masks={card!.masks!} revealed={revealed} />
                      <div className="mt-2 text-center text-[12px] text-text3">
                        {revealed ? '已揭示' : '点击卡片揭示'}
                      </div>
                    </div>
                  )}
                </div>

                {/* 左右评分图例 */}
                <div className="mt-3 flex items-center justify-between border-t border-divider pt-[14px]">
                  <span className="flex items-center gap-[6px]">
                    <span className="text-[16px] font-bold text-good">←</span>
                    <span className="text-[12px] font-semibold text-text2">已经会了</span>
                  </span>
                  <span className="flex items-center gap-[6px]">
                    <span className="text-[12px] font-semibold text-text2">需要复习</span>
                    <span className="text-[16px] font-bold text-primary">→</span>
                  </span>
                </div>
              </div>

              {/* 方向叠层 */}
              <Overlay opacity={op('left')} cls="bg-good/[0.9] border-good" label="已经会了" arrow="←" arrowFirst />
              <Overlay opacity={op('right')} cls="bg-primary/[0.9] border-primary" label="需要复习" arrow="→" />
            </motion.div>
          </>
        )}
      </div>

      {/* 底部 */}
      <div className="flex flex-shrink-0 justify-center px-5 pb-[30px] pt-[14px]">
        {!isCustom && (
          <button
            onClick={moreNew}
            className="inline-flex items-center gap-[7px] rounded-md bg-transparent px-[18px] py-[11px] text-text2 transition-colors hover:bg-surface2"
          >
            <Plus size={17} className="text-text2" />
            <span className="text-[14px] font-semibold">再来一组新知识点</span>
          </button>
        )}
      </div>
    </div>
  )
}

function CardTag({ tag, leech }: { tag: string; leech: boolean }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="rounded-lg bg-primary/10 px-[11px] py-[5px] text-[12px] font-semibold text-primary-ink">
        {tag}
      </span>
      {leech && (
        <span className="inline-flex items-center gap-1 rounded-lg bg-hard/[0.14] px-[9px] py-[4px] text-[11px] font-bold text-[oklch(0.52_0.13_55)] dark:bg-hard/[0.20] dark:text-[oklch(0.80_0.13_62)]">
          <AlertTriangle size={12} className="text-hard" />
          难点
        </span>
      )}
    </span>
  )
}

function Overlay({
  opacity,
  cls,
  label,
  arrow,
  arrowFirst,
}: {
  opacity: number
  cls: string
  label: string
  arrow: string
  arrowFirst?: boolean
}) {
  const arrowEl = <span className="text-[28px] text-white">{arrow}</span>
  const labelEl = <span className="text-[28px] font-extrabold text-white">{label}</span>
  return (
    <div
      style={{ opacity }}
      className={`pointer-events-none absolute inset-0 flex items-center justify-center gap-[10px] rounded-xl border-[3px] ${cls}`}
    >
      {arrowFirst ? (
        <>
          {arrowEl}
          {labelEl}
        </>
      ) : (
        <>
          {labelEl}
          {arrowEl}
        </>
      )}
    </div>
  )
}

function Completion({
  onMore,
  onHome,
  showMore,
}: {
  onMore: () => void
  onHome: () => void
  showMore: boolean
}) {
  return (
    <div className="flex flex-col items-center gap-[18px] px-6 text-center animate-fade-in">
      <div className="flex h-[84px] w-[84px] items-center justify-center rounded-full bg-good/[0.12] dark:bg-good/[0.18]">
        <Check size={40} className="text-good" />
      </div>
      <div className="flex flex-col items-center gap-[6px]">
        <span className="text-[19px] font-extrabold text-text1">本轮已完成</span>
        <span className="text-[13px] font-medium text-text2">坚持就是胜利，明天继续保持。</span>
      </div>
      <div className="mt-1 flex gap-3">
        {showMore && (
          <button
            onClick={onMore}
            className="inline-flex h-[46px] items-center gap-[7px] rounded-[13px] bg-primary-solid px-[20px] text-[15px] font-bold text-white shadow-cta"
          >
            <Refresh size={16} className="text-white" />
            再来一组
          </button>
        )}
        <button
          onClick={onHome}
          className="inline-flex h-[46px] items-center rounded-[13px] border border-border bg-surface px-[20px] text-[15px] font-bold text-text1"
        >
          返回主页
        </button>
      </div>
    </div>
  )
}
