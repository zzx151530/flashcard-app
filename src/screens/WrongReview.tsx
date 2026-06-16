import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../state/store'
import { dueWrongQueue } from '../state/selectors'
import { answerText } from '../lib/grading'
import { X, Check, Lightbulb } from '../components/Icons'
import SpeakButton from '../components/SpeakButton'
import RichText from '../components/RichText'

export default function WrongReview() {
  const nav = useNavigate()
  const index = useStore((s) => s.index)!
  const gradeWrong = useStore((s) => s.gradeWrong)
  const showToast = useStore((s) => s.showToast)

  const [queue] = useState<string[]>(() =>
    dueWrongQueue(index, useStore.getState().progress),
  )
  const [pos, setPos] = useState(0)
  const [revealed, setRevealed] = useState(false)

  const done = pos >= queue.length
  const meta = !done ? index.questionById.get(queue[pos]) : undefined
  const remaining = queue.length - pos

  function grade(correct: boolean) {
    if (!meta) return
    const resolved = gradeWrong(meta.question.id, correct)
    if (resolved) showToast('已掌握，移出错题队列', 'ok')
    setRevealed(false)
    setPos((p) => p + 1)
  }

  return (
    <div className="flex h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden bg-bg">
      <div style={{ height: 'env(safe-area-inset-top)' }} />
      <div className="flex flex-shrink-0 items-center justify-between px-5 pb-[14px] pt-[10px]">
        <button onClick={() => nav('/wrong')} className="bg-transparent text-text2">
          <X size={22} />
        </button>
        <span className="text-[13px] font-bold text-text2">
          错题复习 · 剩余 <span className="text-text1">{Math.max(0, remaining)}</span>
        </span>
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto px-5 pb-6 no-scrollbar">
        {done || !meta ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-[18px] pb-16 text-center animate-fade-in">
            <div className="flex h-[84px] w-[84px] items-center justify-center rounded-full bg-good/[0.12] dark:bg-good/[0.18]">
              <Check size={40} className="text-good" />
            </div>
            <span className="text-[19px] font-extrabold text-text1">
              {queue.length === 0 ? '暂无到期错题' : '错题复习完成'}
            </span>
            <button
              onClick={() => nav('/wrong')}
              className="inline-flex h-[46px] items-center rounded-[13px] bg-primary-solid px-[22px] text-[15px] font-bold text-white shadow-cta"
            >
              返回错题集
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4 animate-fade-in">
            <span className="self-start rounded-lg bg-primary/10 px-[11px] py-[5px] text-[12px] font-semibold text-primary-ink">
              {meta.tag}
            </span>

            <div className="flex items-start gap-2">
              <RichText
                text={meta.question.stem}
                markdown
                className="flex-1 text-[20px] font-bold -tracking-[0.01em] text-text1"
              />
              {meta.deckId.startsWith('english') && (
                <SpeakButton text={meta.question.stem.replace(/_{3,}/g, ' blank ')} />
              )}
            </div>

            {meta.question.type === 'mcq' && (
              <div className="flex flex-col gap-2">
                {meta.question.options.map((o, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-3 rounded-[14px] border p-[13px_14px] ${
                      revealed && i === meta.question.answer
                        ? 'border-[1.5px] border-good bg-good/10'
                        : 'border-border bg-surface'
                    }`}
                  >
                    <span className="flex h-[26px] w-[26px] flex-shrink-0 items-center justify-center rounded bg-surface2 text-[13px] font-bold text-text2">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="text-[15px] text-text1">{o}</span>
                  </div>
                ))}
              </div>
            )}

            {!revealed ? (
              <button
                onClick={() => setRevealed(true)}
                className="h-[50px] rounded-[13px] bg-primary-solid text-[16px] font-bold text-white shadow-cta"
              >
                显示答案
              </button>
            ) : (
              <>
                <div className="flex items-center gap-[10px] rounded-md border-[1.5px] border-good bg-good/10 px-[14px] py-3">
                  <Check size={18} className="text-good" />
                  <span className="text-[15px] font-bold text-text1">
                    {answerText(meta.question)}
                  </span>
                </div>
                <div className="flex flex-col gap-[7px] rounded-[14px] bg-surface2 px-4 py-[15px]">
                  <div className="flex items-center gap-[7px]">
                    <Lightbulb size={15} className="text-primary" />
                    <span className="text-[12px] font-bold text-primary-ink">解析</span>
                  </div>
                  <RichText
                    text={meta.question.explanation}
                    markdown
                    className="text-[14px] leading-[1.65] text-text2"
                  />
                </div>
                <div className="flex gap-[10px]">
                  <button
                    onClick={() => grade(true)}
                    className="flex h-[50px] flex-1 items-center justify-center gap-[7px] rounded-[13px] border-[1.5px] border-good bg-good/10 text-[15px] font-bold text-good-ink"
                  >
                    <Check size={18} className="text-good" />
                    答对了
                  </button>
                  <button
                    onClick={() => grade(false)}
                    className="flex h-[50px] flex-1 items-center justify-center gap-[7px] rounded-[13px] border-[1.5px] border-again bg-surface text-[15px] font-bold text-again-ink"
                  >
                    <X size={18} className="text-again" strokeWidth={2.4} />
                    答错了
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
