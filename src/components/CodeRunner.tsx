import { useState } from 'react'
import { Play } from './Icons'
import { runPython, pyodideStarted } from '../lib/python'
import { highlight } from '../lib/highlight'

/** 浏览器内运行纯 Python：懒加载 Pyodide，输出面板。 */
export default function CodeRunner({ code }: { code: string }) {
  const [busy, setBusy] = useState(false)
  const [out, setOut] = useState<{ ok: boolean; output: string } | null>(null)
  const [phase, setPhase] = useState('')

  async function run() {
    setBusy(true)
    setPhase(pyodideStarted() ? '运行中…' : '首次加载 Python 运行环境…')
    setOut(null)
    const r = await runPython(code)
    setOut(r)
    setBusy(false)
    setPhase('')
  }

  return (
    <div className="flex flex-col gap-[10px]">
      <div className="overflow-x-auto rounded-[14px] border border-border bg-[oklch(0.255_0.008_260)] p-4 font-mono text-[13px] leading-[1.7] text-[oklch(0.965_0.003_260)] dark:bg-[oklch(0.13_0.006_260)]">
        <code>
          {highlight(code, 'python').map((t, i) => (
            <span key={i} style={t.color ? { color: t.color } : undefined}>
              {t.text}
            </span>
          ))}
        </code>
      </div>

      <button
        onClick={run}
        disabled={busy}
        className="inline-flex h-[44px] items-center justify-center gap-2 self-start rounded-md bg-primary/10 px-4 text-[14px] font-bold text-primary-ink disabled:opacity-60"
      >
        <Play size={14} className="text-primary-ink" />
        {busy ? phase : '运行'}
      </button>

      {out && (
        <div
          className={`whitespace-pre-wrap break-words rounded-[12px] border px-4 py-3 font-mono text-[13px] leading-[1.6] ${
            out.ok
              ? 'border-border bg-surface2 text-text1'
              : 'border-again bg-again/[0.08] text-again-ink'
          }`}
        >
          {out.output}
        </div>
      )}
    </div>
  )
}
