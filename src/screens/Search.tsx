import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../state/store'
import { searchContent } from '../state/selectors'
import { answerText } from '../lib/grading'
import { ChevronLeft, Search as SearchIcon, Lightbulb, ChevronRight } from '../components/Icons'
import RichText from '../components/RichText'

export default function Search() {
  const nav = useNavigate()
  const index = useStore((s) => s.index)!
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  const hits = useMemo(() => searchContent(index, q), [index, q])

  return (
    <div className="flex h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden bg-bg">
      <div style={{ height: 'env(safe-area-inset-top)' }} />
      <div className="flex flex-shrink-0 items-center gap-2 px-4 pb-3 pt-2">
        <button onClick={() => nav(-1)} className="bg-transparent p-1 text-text2">
          <ChevronLeft size={22} />
        </button>
        <div className="flex h-[44px] flex-1 items-center gap-2 rounded-md border border-border bg-field px-3">
          <SearchIcon size={18} className="text-text3" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索卡片正反面、题干…"
            className="flex-1 bg-transparent text-[15px] text-text1 outline-none placeholder:text-text3"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 pb-6 no-scrollbar">
        {q.trim() === '' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 pb-20 text-center text-text3">
            <SearchIcon size={34} className="text-text3" />
            <span className="text-[14px]">输入关键词，搜索全部卡片与题目</span>
          </div>
        ) : hits.length === 0 ? (
          <div className="flex flex-1 items-center justify-center pb-20 text-[14px] text-text2">
            没有匹配「{q.trim()}」的内容
          </div>
        ) : (
          hits.map((h) => {
            const expanded = open === h.kind + h.id
            const qm = h.kind === 'question' ? index.questionById.get(h.id) : null
            return (
              <div
                key={h.kind + h.id}
                className="overflow-hidden rounded-lg border border-border bg-surface"
              >
                <button
                  onClick={() => {
                    if (h.kind === 'card') nav('/review', { state: { queue: [h.id] } })
                    else setOpen(expanded ? null : h.kind + h.id)
                  }}
                  className="flex w-full items-center gap-3 p-[12px_13px] text-left"
                >
                  <span
                    className={`flex-shrink-0 rounded-[7px] px-[9px] py-[3px] text-[11px] font-bold ${
                      h.kind === 'card'
                        ? 'bg-primary/10 text-primary-ink'
                        : 'bg-surface2 text-text2'
                    }`}
                  >
                    {h.kind === 'card' ? '卡片' : h.sub}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                    <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[15px] font-semibold text-text1">
                      {h.title}
                    </span>
                    <span className="text-[11px] text-text3">{h.tag}</span>
                  </div>
                  <ChevronRight size={18} className="text-text3" />
                </button>

                {expanded && qm && (
                  <div className="flex flex-col gap-2 border-t border-divider px-[13px] py-3">
                    <span className="text-[13px] font-bold text-good-ink">
                      答案：{answerText(qm.question)}
                    </span>
                    <div className="flex items-start gap-[7px]">
                      <Lightbulb size={14} className="mt-[2px] text-primary" />
                      <RichText
                        text={qm.question.explanation}
                        markdown
                        className="flex-1 text-[13px] leading-[1.6] text-text2"
                      />
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
