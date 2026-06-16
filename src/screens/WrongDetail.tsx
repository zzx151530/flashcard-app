import { useMemo } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../state/store'
import { ChevronLeft, Lightbulb, Check, X, Trash } from '../components/Icons'
import { answerText } from '../lib/grading'
import RichText from '../components/RichText'

export default function WrongDetail() {
  const { id = '' } = useParams()
  const questionId = decodeURIComponent(id)
  const nav = useNavigate()
  const index = useStore((s) => s.index)!
  const progress = useStore((s) => s.progress)
  const resolveWrong = useStore((s) => s.resolveWrong)
  const deleteWrongs = useStore((s) => s.deleteWrongs)

  const meta = index.questionById.get(questionId)
  const entry = useMemo(() => {
    const list = progress.wrongAnswers
      .filter((w) => w.questionId === questionId)
      .sort((a, b) => +new Date(b.wrongAt) - +new Date(a.wrongAt))
    return list[0]
  }, [progress.wrongAnswers, questionId])

  if (!meta || !entry) return <Navigate to="/wrong" replace />

  const q = meta.question
  const myLetter =
    q.type === 'mcq' ? q.options.findIndex((o) => o === entry.myAnswer) : -1
  const myAnswerLabel =
    q.type === 'mcq' && myLetter >= 0
      ? `${String.fromCharCode(65 + myLetter)}. ${entry.myAnswer}`
      : entry.myAnswer

  return (
    <div className="flex h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden bg-bg">
      <div style={{ height: 'env(safe-area-inset-top)' }} />

      {/* 头部 */}
      <div className="flex flex-shrink-0 items-center justify-between px-5 pb-[14px] pt-1">
        <button
          onClick={() => nav('/wrong')}
          className="inline-flex items-center gap-1 bg-transparent py-1"
        >
          <ChevronLeft size={22} className="text-text2" />
          <span className="text-[15px] font-semibold text-text2">错题集</span>
        </button>
        <span className="rounded-lg bg-primary/10 px-[11px] py-[5px] text-[12px] font-semibold text-primary-ink">
          {meta.tag}
        </span>
      </div>

      {/* 内容 */}
      <div className="no-scrollbar flex flex-1 flex-col gap-[14px] overflow-y-auto px-5 pb-5">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-text3">
            题目
          </span>
          <div className="text-[20px] font-bold -tracking-[0.01em] text-text1">
            {q.stem}
          </div>
          {q.type === 'mcq' && (
            <div className="text-[14px] leading-[1.9] text-text2">
              {q.options.map((o, i) => (
                <span key={i}>
                  {String.fromCharCode(65 + i)}. {o}
                  {i < q.options.length - 1 ? '　' : ''}
                  {i % 2 === 1 && i < q.options.length - 1 ? <br /> : ''}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 我的作答 */}
        <div className="flex flex-col gap-[7px]">
          <span className="text-[12px] font-bold text-again-ink">我的作答</span>
          <div className="flex items-center gap-[10px] rounded-md border-[1.5px] border-again bg-again/[0.08] px-[14px] py-3">
            <X size={18} className="text-again" strokeWidth={2.4} />
            <span className="text-[15px] font-semibold text-text1">
              {myAnswerLabel || '（未作答）'}
            </span>
          </div>
        </div>

        {/* 正确答案 / 参考答案 */}
        <div className="flex flex-col gap-[7px]">
          <span className="text-[12px] font-bold text-good-ink">
            {q.type === 'short' ? '参考答案' : '正确答案'}
          </span>
          <div className="flex items-center gap-[10px] rounded-md border-[1.5px] border-good bg-good/10 px-[14px] py-3">
            <Check size={18} className="text-good" />
            <span className="text-[15px] font-bold text-text1">
              {answerText(q)}
            </span>
          </div>
        </div>

        {/* 解析 */}
        <div className="flex flex-col gap-[7px] rounded-[14px] bg-surface2 px-4 py-[15px]">
          <div className="flex items-center gap-[7px]">
            <Lightbulb size={15} className="text-primary" />
            <span className="text-[12px] font-bold text-primary-ink">解析</span>
          </div>
          <RichText text={q.explanation} markdown className="text-[14px] leading-[1.65] text-text2" />
        </div>
      </div>

      {/* 底部操作 */}
      <div className="flex flex-shrink-0 gap-3 border-t border-border bg-surface px-5 pb-[30px] pt-3">
        <button
          onClick={() => {
            resolveWrong(questionId)
            nav('/wrong')
          }}
          className="flex h-[50px] flex-[2] items-center justify-center gap-2 rounded-[13px] bg-good text-[15px] font-bold text-white shadow-[0_4px_12px_oklch(0.66_0.15_152_/_0.28)] dark:text-bg"
        >
          <Check size={18} className="text-white dark:text-bg" />
          标记已掌握
        </button>
        <button
          onClick={() => {
            deleteWrongs([questionId])
            nav('/wrong')
          }}
          className="flex h-[50px] flex-1 items-center justify-center gap-[6px] rounded-[13px] border-[1.5px] border-again/40 bg-surface text-[15px] font-bold text-again-ink"
        >
          <Trash size={17} className="text-again" />
          删除
        </button>
      </div>
    </div>
  )
}
