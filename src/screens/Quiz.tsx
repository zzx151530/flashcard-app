import { useMemo, useState } from 'react'
import { useStore } from '../state/store'
import AppFrame from '../components/AppFrame'
import type { QuestionMeta } from '../lib/content'
import { parseCloze } from '../lib/content'
import { isClozeCorrect } from '../lib/grading'
import { isDeckEnabled, unresolvedWrongCount } from '../state/selectors'
import {
  ChevronDown,
  Refresh,
  Lightbulb,
  Check,
  X,
} from '../components/Icons'
import SpeakButton from '../components/SpeakButton'
import RichText from '../components/RichText'

const TYPE_LABEL = { mcq: '选择题', cloze: '填空题', short: '简答题' } as const
const QUIZ_SIZE = 10

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function Quiz() {
  const index = useStore((s) => s.index)!
  const settings = useStore((s) => s.settings)
  const progress = useStore((s) => s.progress)
  const recordWrong = useStore((s) => s.recordWrong)

  const wrongCount = useMemo(
    () => unresolvedWrongCount(index, progress),
    [index, progress],
  )

  const enabledDecks = index.content.decks.filter((d) =>
    isDeckEnabled(settings, d.id),
  )

  const [scope, setScope] = useState<'all' | string>('all')
  const [menuOpen, setMenuOpen] = useState(false)
  const [seed, setSeed] = useState(0) // 改变即重洗

  const set = useMemo<QuestionMeta[]>(() => {
    void seed
    const pool = index.questions.filter((q) =>
      scope === 'all' ? isDeckEnabled(settings, q.deckId) : q.deckId === scope,
    )
    return shuffle(pool).slice(0, QUIZ_SIZE)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, settings, scope, seed])

  const [qi, setQi] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [chosen, setChosen] = useState<number | null>(null)
  const [input, setInput] = useState('')
  const [correct, setCorrect] = useState<boolean | null>(null)
  const [doneCount, setDoneCount] = useState({ right: 0, total: 0 })

  const cur = set[qi]
  const finished = qi >= set.length

  function reset() {
    setQi(0)
    setAnswered(false)
    setChosen(null)
    setInput('')
    setCorrect(null)
    setDoneCount({ right: 0, total: 0 })
  }

  function reshuffle(newScope?: 'all' | string) {
    if (newScope !== undefined) setScope(newScope)
    setSeed((s) => s + 1)
    reset()
  }

  function next() {
    setAnswered(false)
    setChosen(null)
    setInput('')
    setCorrect(null)
    setQi((i) => i + 1)
  }

  function recordResult(ok: boolean, myAnswer: string) {
    setCorrect(ok)
    setAnswered(true)
    setDoneCount((d) => ({ right: d.right + (ok ? 1 : 0), total: d.total + 1 }))
    if (!ok && cur) recordWrong(cur.question.id, myAnswer)
  }

  function answerMcq(i: number) {
    if (answered || !cur || cur.question.type !== 'mcq') return
    setChosen(i)
    recordResult(i === cur.question.answer, cur.question.options[i])
  }

  function submitCloze() {
    if (!cur || cur.question.type !== 'cloze') return
    if (!input.trim()) return
    recordResult(isClozeCorrect(input, cur.question.answer), input.trim())
  }

  function submitShort() {
    if (!cur || cur.question.type !== 'short') return
    if (!input.trim()) return
    setAnswered(true) // 简答先展开参考答案，再自评
  }

  function selfGrade(ok: boolean) {
    if (!cur || cur.question.type !== 'short') return
    setDoneCount((d) => ({ right: d.right + (ok ? 1 : 0), total: d.total + 1 }))
    if (!ok) recordWrong(cur.question.id, input.trim() || '（未作答）')
    next()
  }

  return (
    <AppFrame tabs wrongCount={wrongCount}>
      {/* 头部 */}
      <div className="relative flex flex-col gap-3 px-5 pb-4 pt-[6px]">
        <div className="flex items-center justify-between gap-[10px]">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex items-center gap-[7px] rounded-[11px] border border-border bg-surface px-[13px] py-[9px]"
          >
            <span className="text-[14px] font-bold text-text1">
              {scope === 'all'
                ? '全部学科'
                : index.deckById.get(scope)?.name ?? '全部学科'}
            </span>
            <ChevronDown size={15} className="text-text3" />
          </button>
          <button
            onClick={() => reshuffle()}
            className="inline-flex items-center gap-[6px] rounded-[11px] bg-primary/10 px-[13px] py-[9px] text-primary-ink"
          >
            <Refresh size={15} className="text-primary-ink" />
            <span className="text-[13px] font-bold">随机一组</span>
          </button>
        </div>
        {!finished && set.length > 0 && (
          <span className="text-[12px] font-semibold text-text3">
            第 {qi + 1} / {set.length} 题 · {TYPE_LABEL[cur.question.type]}
          </span>
        )}

        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setMenuOpen(false)}
            />
            <div className="absolute left-5 top-[58px] z-20 w-[220px] overflow-hidden rounded-md border border-border bg-surface shadow-float animate-fade-in">
              <MenuItem
                label="全部学科"
                active={scope === 'all'}
                onClick={() => {
                  setMenuOpen(false)
                  reshuffle('all')
                }}
              />
              {enabledDecks.map((d) => (
                <MenuItem
                  key={d.id}
                  label={d.name}
                  active={scope === d.id}
                  onClick={() => {
                    setMenuOpen(false)
                    reshuffle(d.id)
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* 题目 */}
      {finished ? (
        <QuizDone score={doneCount} onAgain={() => reshuffle()} />
      ) : set.length === 0 ? (
        <EmptyQuiz />
      ) : (
        <div className="flex flex-col gap-[14px] px-5 pb-6">
          {cur.question.type === 'mcq' && (
            <McqView
              q={cur.question}
              english={cur.deckId.startsWith('english')}
              answered={answered}
              chosen={chosen}
              onChoose={answerMcq}
              onNext={next}
            />
          )}
          {cur.question.type === 'cloze' && (
            <ClozeView
              q={cur.question}
              english={cur.deckId.startsWith('english')}
              answered={answered}
              correct={correct}
              input={input}
              setInput={setInput}
              onSubmit={submitCloze}
              onNext={next}
            />
          )}
          {cur.question.type === 'short' && (
            <ShortView
              q={cur.question}
              answered={answered}
              input={input}
              setInput={setInput}
              onSubmit={submitShort}
              onSelf={selfGrade}
            />
          )}
        </div>
      )}
    </AppFrame>
  )
}

function MenuItem({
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
      className="flex w-full items-center justify-between border-b border-divider px-4 py-3 text-left last:border-b-0"
    >
      <span
        className={`text-[14px] ${active ? 'font-bold text-primary' : 'font-medium text-text1'}`}
      >
        {label}
      </span>
      {active && <Check size={15} className="text-primary" />}
    </button>
  )
}

function Explanation({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-[7px] rounded-[14px] bg-surface2 px-4 py-[15px]">
      <div className="flex items-center gap-[7px]">
        <Lightbulb size={15} className="text-primary" />
        <span className="text-[12px] font-bold tracking-[0.04em] text-primary-ink">
          解析
        </span>
      </div>
      <RichText text={text} markdown className="text-[14px] leading-[1.65] text-text2" />
    </div>
  )
}

function NextButton({ onNext }: { onNext: () => void }) {
  return (
    <button
      onClick={onNext}
      className="h-[50px] rounded-[13px] bg-primary-solid text-[16px] font-bold text-white shadow-cta"
    >
      下一题
    </button>
  )
}

function McqView({
  q,
  english,
  answered,
  chosen,
  onChoose,
  onNext,
}: {
  q: Extract<QuestionMeta['question'], { type: 'mcq' }>
  english: boolean
  answered: boolean
  chosen: number | null
  onChoose: (i: number) => void
  onNext: () => void
}) {
  return (
    <>
      <div className="flex items-start gap-2">
        <div className="flex-1 text-[21px] font-bold -tracking-[0.01em] text-text1">
          {q.stem}
        </div>
        {english && <SpeakButton text={q.stem.replace(/_{3,}/g, ' blank ')} />}
      </div>
      <div className="flex flex-col gap-[10px]">
        {q.options.map((opt, i) => {
          const isCorrect = i === q.answer
          const isChosen = i === chosen
          let cls =
            'border border-border bg-surface'
          let badge = 'bg-surface2 text-text2'
          let icon: 'check' | 'x' | null = null
          let dim = false
          let textCls = 'font-semibold text-text1'
          if (answered) {
            if (isCorrect) {
              cls = 'border-[1.5px] border-good bg-good/10'
              badge = 'bg-good text-white'
              icon = 'check'
              textCls = 'font-bold text-text1'
            } else if (isChosen) {
              cls = 'border-[1.5px] border-again bg-again/[0.08]'
              badge = 'bg-again text-white'
              icon = 'x'
            } else {
              dim = true
              textCls = 'font-semibold text-text2'
            }
          }
          return (
            <button
              key={i}
              disabled={answered}
              onClick={() => onChoose(i)}
              className={`flex items-center gap-3 rounded-[14px] p-[14px_15px] text-left transition-colors ${cls} ${
                dim ? 'opacity-60' : ''
              }`}
            >
              <span
                className={`flex h-[26px] w-[26px] flex-shrink-0 items-center justify-center rounded text-[13px] font-bold ${badge}`}
              >
                {String.fromCharCode(65 + i)}
              </span>
              <span className={`flex-1 text-[15px] ${textCls}`}>{opt}</span>
              {icon === 'check' && <Check size={20} className="text-good" />}
              {icon === 'x' && <X size={20} className="text-again" strokeWidth={2.4} />}
            </button>
          )
        })}
      </div>
      {answered && <Explanation text={q.explanation} />}
      {answered && <NextButton onNext={onNext} />}
    </>
  )
}

function ClozeView({
  q,
  english,
  answered,
  correct,
  input,
  setInput,
  onSubmit,
  onNext,
}: {
  q: Extract<QuestionMeta['question'], { type: 'cloze' }>
  english: boolean
  answered: boolean
  correct: boolean | null
  input: string
  setInput: (v: string) => void
  onSubmit: () => void
  onNext: () => void
}) {
  const { before, after } = parseCloze(q.stem)
  return (
    <>
      {english && (
        <div className="flex justify-end">
          <SpeakButton text={q.stem.replace(/_{3,}/g, ' blank ')} />
        </div>
      )}
      <div className="text-[22px] font-bold leading-[1.5] -tracking-[0.01em] text-text1">
        {before}
        {answered ? (
          <span className="mx-1 inline-block min-w-[54px] border-b-[2.5px] border-good text-center font-extrabold text-good-ink">
            {q.answer[0]}
          </span>
        ) : (
          <span className="mx-1 inline-block min-w-[54px] border-b-[2.5px] border-text3 text-center align-baseline" />
        )}
        {after}
      </div>

      {!answered ? (
        <input
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
          placeholder="输入你的答案…"
          className="h-[50px] rounded-[13px] border border-border bg-surface px-4 text-[15px] text-text1 outline-none placeholder:text-text3 focus:border-primary focus:ring-[3px] focus:ring-primary/15"
        />
      ) : (
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-text3">你的回答</span>
          <div
            className={`flex h-[50px] items-center justify-between rounded-[13px] border-[1.5px] px-4 ${
              correct ? 'border-good bg-good/10' : 'border-again bg-again/[0.08]'
            }`}
          >
            <span className="text-[16px] font-bold text-text1">{input.trim()}</span>
            <span className="inline-flex items-center gap-[6px]">
              {correct ? (
                <Check size={19} className="text-good" />
              ) : (
                <X size={19} className="text-again" strokeWidth={2.4} />
              )}
              <span
                className={`text-[13px] font-bold ${correct ? 'text-good-ink' : 'text-again-ink'}`}
              >
                {correct ? '正确' : '错误'}
              </span>
            </span>
          </div>
        </div>
      )}

      {answered && <Explanation text={q.explanation} />}
      {!answered ? (
        <button
          onClick={onSubmit}
          disabled={!input.trim()}
          className="h-[50px] rounded-[13px] bg-primary-solid text-[16px] font-bold text-white shadow-cta disabled:opacity-50"
        >
          提交
        </button>
      ) : (
        <NextButton onNext={onNext} />
      )}
    </>
  )
}

function ShortView({
  q,
  answered,
  input,
  setInput,
  onSubmit,
  onSelf,
}: {
  q: Extract<QuestionMeta['question'], { type: 'short' }>
  answered: boolean
  input: string
  setInput: (v: string) => void
  onSubmit: () => void
  onSelf: (ok: boolean) => void
}) {
  return (
    <>
      <div className="text-[19px] font-bold leading-[1.5] -tracking-[0.01em] text-text1">
        {q.stem}
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[12px] font-semibold text-text3">你的回答</span>
        {!answered ? (
          <textarea
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="写下你的回答…"
            rows={3}
            className="min-h-[64px] resize-none rounded-[13px] border border-border bg-surface px-[15px] py-[13px] text-[15px] leading-[1.6] text-text1 outline-none placeholder:text-text3 focus:border-primary focus:ring-[3px] focus:ring-primary/15"
          />
        ) : (
          <div className="min-h-[64px] rounded-[13px] border border-border bg-field px-[15px] py-[13px] text-[15px] leading-[1.6] text-text1">
            {input.trim() || '（未作答）'}
          </div>
        )}
      </div>

      {!answered ? (
        <button
          onClick={onSubmit}
          disabled={!input.trim()}
          className="h-[50px] rounded-[13px] bg-primary-solid text-[16px] font-bold text-white shadow-cta disabled:opacity-50"
        >
          提交
        </button>
      ) : (
        <>
          <div className="flex flex-col gap-[9px] rounded-[14px] border border-primary/[0.18] bg-primary/[0.07] px-4 py-[15px]">
            <div className="flex items-center gap-[7px]">
              <Lightbulb size={15} className="text-primary-ink" />
              <span className="text-[12px] font-bold tracking-[0.04em] text-primary-ink">
                参考答案 · 解析
              </span>
            </div>
            <div className="flex flex-col gap-1 text-[14px] leading-[1.7] text-text2">
              <span className="font-semibold text-text1">{q.answer}</span>
              <RichText text={q.explanation} markdown />
            </div>
          </div>
          <div className="flex gap-[10px]">
            <button
              onClick={() => onSelf(true)}
              className="flex h-[50px] flex-1 items-center justify-center gap-[7px] rounded-[13px] border-[1.5px] border-good bg-good/10 text-[15px] font-bold text-good-ink"
            >
              <Check size={18} className="text-good" />
              我对了
            </button>
            <button
              onClick={() => onSelf(false)}
              className="flex h-[50px] flex-1 items-center justify-center gap-[7px] rounded-[13px] border-[1.5px] border-again bg-surface text-[15px] font-bold text-again-ink"
            >
              <X size={18} className="text-again" strokeWidth={2.4} />
              我错了
            </button>
          </div>
        </>
      )}
    </>
  )
}

function QuizDone({
  score,
  onAgain,
}: {
  score: { right: number; total: number }
  onAgain: () => void
}) {
  const pct = score.total ? Math.round((score.right / score.total) * 100) : 0
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-[18px] px-10 pb-16 text-center animate-fade-in">
      <div className="flex h-[84px] w-[84px] items-center justify-center rounded-full bg-primary/[0.12] dark:bg-primary/[0.20]">
        <Check size={40} className="text-primary" />
      </div>
      <div className="flex flex-col items-center gap-[6px]">
        <span className="text-[19px] font-extrabold text-text1">本组完成</span>
        <span className="text-[14px] font-medium text-text2">
          答对 {score.right} / {score.total} 题 · 正确率 {pct}%
        </span>
      </div>
      <button
        onClick={onAgain}
        className="mt-1 inline-flex h-[46px] items-center gap-[7px] rounded-[13px] bg-primary-solid px-[22px] text-[15px] font-bold text-white shadow-cta"
      >
        <Refresh size={16} className="text-white" />
        再来一组
      </button>
    </div>
  )
}

function EmptyQuiz() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-10 pb-16 text-center">
      <span className="text-[16px] font-bold text-text1">该学科暂无题目</span>
      <span className="text-[13px] text-text2">换一个学科或选择「全部学科」。</span>
    </div>
  )
}
