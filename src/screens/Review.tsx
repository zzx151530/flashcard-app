import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from 'framer-motion'
import { useStore } from '../state/store'
import type { Gesture } from '../types'
import { parseCloze, filledSentence, type CardMeta } from '../lib/content'
import { isClozeCorrect } from '../lib/grading'
import { buildReviewQueue, nextNewCards, cardLeech } from '../state/selectors'
import { X, Plus, Check, TapHint, Undo, AlertTriangle } from '../components/Icons'
import SpeakButton from '../components/SpeakButton'
import RichText from '../components/RichText'
import CodeRunner from '../components/CodeRunner'
import ImageOcclusion from '../components/ImageOcclusion'

const THRESH = 110

const isEnglish = (m: CardMeta) => m.deckId.startsWith('english')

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
    isCustom ? customQueue! : buildReviewQueue(index, useStore.getState().progress, settings, scope),
  )
  const [pos, setPos] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [writeInput, setWriteInput] = useState('')
  const [writeResult, setWriteResult] = useState<boolean | null>(null)

  useEffect(() => {
    clearUndo()
  }, [clearUndo])

  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const cardOpacity = useMotionValue(1)
  const rotate = useTransform(x, (v) => v * 0.04)

  const [drag, setDrag] = useState({ x: 0, y: 0 })
  const overlayOpacity = (dir: Gesture): number => {
    const { x: xv, y: yv } = drag
    const horiz = Math.abs(xv) > Math.abs(yv)
    let active = false
    let mag = 0
    if (dir === 'right') (active = horiz && xv > 0), (mag = xv)
    else if (dir === 'left') (active = horiz && xv < 0), (mag = -xv)
    else if (dir === 'down') (active = !horiz && yv > 0), (mag = yv)
    else (active = !horiz && yv < 0), (mag = -yv)
    return active ? Math.min(mag / THRESH, 1) * 0.92 : 0
  }

  const total = queue.length
  const remaining = total - pos
  const pct = total > 0 ? Math.round((pos / total) * 100) : 0
  const done = pos >= total

  const meta = !done ? index.cardById.get(queue[pos]) : undefined
  const card = meta?.card
  const cloze = useMemo(() => (card ? parseCloze(card.front) : null), [card])
  const isImage = !!(card?.image && card.masks?.length)
  const useWrite = !!settings.writeMode && !!card?.answerKey && !isImage
  const leech = !!card && cardLeech(progress, card.id)
  const md = card?.format === 'markdown'

  function resetCardState() {
    x.set(0)
    y.set(0)
    cardOpacity.set(1)
    setDrag({ x: 0, y: 0 })
    setFlipped(false)
    setWriteInput('')
    setWriteResult(null)
  }

  function advance() {
    resetCardState()
    setPos((p) => p + 1)
  }

  async function commit(dir: Gesture) {
    if (!card) return
    const fly: Record<Gesture, [number, number]> = {
      left: [-640, 0],
      right: [640, 0],
      up: [0, -760],
      down: [0, 760],
    }
    const [tx, ty] = fly[dir]
    const opts = { duration: 0.28, ease: 'easeIn' as const }
    await Promise.all([
      animate(x, tx, opts),
      animate(y, ty, opts),
      animate(cardOpacity, 0, { duration: 0.28 }),
    ])
    reviewCard(card.id, dir)
    advance()
  }

  function onDragMove(_: unknown, info: PanInfo) {
    setDrag({ x: info.offset.x, y: info.offset.y })
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    const dx = info.offset.x
    const dy = info.offset.y
    const horiz = Math.abs(dx) > Math.abs(dy)
    const mag = horiz ? Math.abs(dx) : Math.abs(dy)
    const dir: Gesture = horiz ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
    if (mag >= THRESH) {
      void commit(dir)
    } else {
      setDrag({ x: 0, y: 0 })
      animate(x, 0, { type: 'spring', stiffness: 500, damping: 34 })
      animate(y, 0, { type: 'spring', stiffness: 500, damping: 34 })
    }
  }

  function submitWrite() {
    if (!card?.answerKey || !writeInput.trim()) return
    setWriteResult(isClozeCorrect(writeInput, [card.answerKey]))
    setFlipped(true)
  }

  function onUndo() {
    if (!lastReview) return
    undoReview()
    resetCardState()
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

      {/* 顶部：关闭 + 撤销 + 剩余 + 进度条 */}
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
            <div className="pointer-events-none absolute h-[412px] w-[300px] translate-y-[26px] scale-[0.92] rounded-xl border border-border bg-surface shadow-soft" />
            <div className="pointer-events-none absolute h-[416px] w-[312px] translate-y-[13px] scale-[0.96] rounded-xl border border-border bg-surface shadow-soft" />

            <motion.div
              key={queue[pos]}
              className="relative h-[430px] w-[324px] max-w-full cursor-pointer touch-none"
              style={{ x, y, rotate, opacity: cardOpacity, perspective: 1400 }}
              drag={flipped}
              dragMomentum={false}
              dragElastic={0.6}
              onDrag={onDragMove}
              onDragEnd={onDragEnd}
              onTap={() => {
                if (!flipped && !useWrite) setFlipped(true)
              }}
            >
              <motion.div
                className="relative h-full w-full"
                style={{ transformStyle: 'preserve-3d' }}
                animate={{ rotateY: flipped ? 180 : 0 }}
                transition={{ duration: 0.55, ease: [0.4, 0, 0.2, 1] }}
              >
                {/* 正面 */}
                <div
                  className="absolute inset-0 flex flex-col justify-between rounded-xl border border-border bg-surface p-[26px] shadow-float"
                  style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <CardTag tag={meta!.tag} leech={leech} />
                  </div>

                  <div className="flex-1 overflow-y-auto py-3 no-scrollbar">
                    {isImage ? (
                      <ImageOcclusion image={card!.image!} masks={card!.masks!} revealed={false} />
                    ) : (
                      <div className="text-[25px] font-bold leading-[1.5] -tracking-[0.01em] text-text1">
                        {cloze?.isCloze ? (
                          <>
                            {cloze.before}
                            <span className="mx-[2px] inline-block min-w-[62px] border-b-[2.5px] border-primary text-center align-baseline" />
                            {cloze.after}
                          </>
                        ) : (
                          card!.front
                        )}
                      </div>
                    )}
                  </div>

                  {useWrite ? (
                    <div className="flex flex-col gap-2">
                      <input
                        value={writeInput}
                        onChange={(e) => setWriteInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && submitWrite()}
                        placeholder="写出答案…"
                        className="h-[46px] rounded-md border border-border bg-field px-4 text-[15px] text-text1 outline-none placeholder:text-text3 focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                      />
                      <button
                        onClick={submitWrite}
                        disabled={!writeInput.trim()}
                        className="h-[46px] rounded-md bg-primary-solid text-[15px] font-bold text-white shadow-cta disabled:opacity-50"
                      >
                        提交比对
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-center">
                      <span className="inline-flex items-center gap-[7px] rounded-full bg-surface2 px-[15px] py-2">
                        <TapHint size={16} className="text-text2" />
                        <span className="text-[13px] font-semibold text-text2">
                          {isImage ? '点击翻面揭示' : '点击翻面看答案'}
                        </span>
                      </span>
                    </div>
                  )}
                </div>

                {/* 背面 */}
                <div
                  className="absolute inset-0 flex flex-col rounded-xl border border-border bg-surface p-[24px] shadow-float"
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <CardTag tag={meta!.tag} leech={leech} />
                    {writeResult !== null && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-[10px] py-1 text-[12px] font-bold ${
                          writeResult
                            ? 'bg-good/[0.12] text-good-ink dark:bg-good/[0.18]'
                            : 'bg-again/[0.10] text-again-ink'
                        }`}
                      >
                        {writeResult ? <Check size={13} className="text-good" /> : <X size={13} className="text-again" strokeWidth={2.6} />}
                        {writeResult ? '答对' : '答错'}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex-1 overflow-y-auto no-scrollbar">
                    {isImage ? (
                      <ImageOcclusion image={card!.image!} masks={card!.masks!} revealed />
                    ) : (
                      cloze?.isCloze && (
                        <div className="text-[14px] font-medium text-text3">
                          {filledSentence(card!.front, card!.back)}
                        </div>
                      )
                    )}

                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-[30px] font-extrabold -tracking-[0.02em] text-primary">
                        {card!.back}
                      </span>
                      {isEnglish(meta!) && (
                        <SpeakButton text={card!.example || filledSentence(card!.front, card!.back)} />
                      )}
                    </div>

                    {card!.example && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-[14px] italic text-text2">{card!.example}</span>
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
                  </div>

                  <div className="flex flex-col gap-[9px] border-t border-divider pt-[14px]">
                    <span className="text-center text-[11px] font-bold uppercase tracking-[0.06em] text-text3">
                      拖动卡片评分
                    </span>
                    <div className="flex justify-between gap-[6px]">
                      <Legend arrow="←" label="重来" cls="text-again" />
                      <Legend arrow="↓" label="有点难" cls="text-hard" />
                      <Legend arrow="→" label="记住了" cls="text-good" />
                      <Legend arrow="↑" label="太简单" cls="text-easy" />
                    </div>
                  </div>
                </div>
              </motion.div>

              <Overlay opacity={overlayOpacity('right')} cls="bg-good/[0.88] border-good" arrowAfter label="记住了" arrow="→" />
              <Overlay opacity={overlayOpacity('left')} cls="bg-again/[0.88] border-again" label="重来" arrow="←" />
              <Overlay opacity={overlayOpacity('up')} cls="bg-easy/[0.88] border-easy" column label="太简单" arrow="↑" arrowFirst />
              <Overlay opacity={overlayOpacity('down')} cls="bg-hard/[0.88] border-hard" column label="有点难" arrow="↓" />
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
            <span className="text-[14px] font-semibold">再来一组新卡</span>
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

function Legend({ arrow, label, cls }: { arrow: string; label: string; cls: string }) {
  return (
    <span className="flex flex-1 flex-col items-center gap-[3px]">
      <span className={`text-[15px] font-bold ${cls}`}>{arrow}</span>
      <span className="text-[11px] font-semibold text-text2">{label}</span>
    </span>
  )
}

function Overlay({
  opacity,
  cls,
  label,
  arrow,
  column,
  arrowAfter,
  arrowFirst,
}: {
  opacity: number
  cls: string
  label: string
  arrow: string
  column?: boolean
  arrowAfter?: boolean
  arrowFirst?: boolean
}) {
  const arrowEl = <span className="text-[30px] text-white">{arrow}</span>
  const labelEl = <span className="text-[30px] font-extrabold text-white">{label}</span>
  return (
    <div
      style={{ opacity }}
      className={`pointer-events-none absolute inset-0 flex items-center justify-center gap-[10px] rounded-xl border-[3px] ${cls} ${
        column ? 'flex-col gap-1' : ''
      }`}
    >
      {arrowAfter ? (
        <>
          {labelEl}
          {arrowEl}
        </>
      ) : arrowFirst ? (
        <>
          {arrowEl}
          {labelEl}
        </>
      ) : column ? (
        <>
          {labelEl}
          {arrowEl}
        </>
      ) : (
        <>
          {arrowEl}
          {labelEl}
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
            <Plus size={17} className="text-white" />
            再来一组新卡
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
