import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../state/store'
import { relativeTime } from '../lib/format'
import { ChevronLeft, Plus, Trash, Inbox as InboxIcon } from '../components/Icons'

export default function Inbox() {
  const nav = useNavigate()
  const inbox = useStore((s) => s.inbox)
  const addInbox = useStore((s) => s.addInbox)
  const deleteInbox = useStore((s) => s.deleteInbox)
  const [text, setText] = useState('')

  function add() {
    if (!text.trim()) return
    addInbox(text)
    setText('')
  }

  return (
    <div className="flex h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden bg-bg">
      <div style={{ height: 'env(safe-area-inset-top)' }} />
      <div className="flex flex-shrink-0 items-center gap-2 px-4 pb-3 pt-2">
        <button onClick={() => nav(-1)} className="bg-transparent p-1 text-text2">
          <ChevronLeft size={22} />
        </button>
        <div className="flex items-center gap-2">
          <InboxIcon size={18} className="text-primary" />
          <span className="text-[18px] font-extrabold text-text1">收集箱</span>
          <span className="text-[13px] font-bold text-text3">{inbox.length}</span>
        </div>
      </div>

      <div className="flex flex-shrink-0 gap-2 px-4 pb-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) add()
          }}
          rows={2}
          placeholder="随手记下新词 / 用法，稍后扩写成卡片…"
          className="min-h-[48px] flex-1 resize-none rounded-md border border-border bg-field px-3 py-[10px] text-[15px] leading-[1.5] text-text1 outline-none placeholder:text-text3 focus:border-primary focus:ring-[3px] focus:ring-primary/15"
        />
        <button
          onClick={add}
          disabled={!text.trim()}
          className="flex h-[48px] w-[48px] flex-shrink-0 items-center justify-center rounded-md bg-primary-solid text-white shadow-cta disabled:opacity-50"
          aria-label="添加"
        >
          <Plus size={20} className="text-white" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 pb-6 no-scrollbar">
        {inbox.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 pb-20 text-center text-text3">
            <InboxIcon size={34} className="text-text3" />
            <span className="text-[14px]">还没有速记，随手记一条吧</span>
          </div>
        ) : (
          inbox.map((it) => (
            <div
              key={it.id}
              className="flex items-start gap-3 rounded-lg border border-border bg-surface p-[12px_13px]"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="whitespace-pre-wrap break-words text-[15px] leading-[1.5] text-text1">
                  {it.text}
                </span>
                <span className="text-[11px] text-text3">{relativeTime(it.createdAt)}</span>
              </div>
              <button
                onClick={() => deleteInbox(it.id)}
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-text3 hover:bg-surface2"
                aria-label="删除"
              >
                <Trash size={16} className="text-text3" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
