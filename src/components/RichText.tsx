import { Fragment } from 'react'
import { parseMarkdown, parseInline } from '../lib/markdown'
import { highlight } from '../lib/highlight'

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((p, i) => {
        if (p.type === 'bold')
          return (
            <b key={i} className="font-semibold text-text1">
              {p.text}
            </b>
          )
        if (p.type === 'code')
          return (
            <code
              key={i}
              className="rounded bg-surface2 px-[5px] py-[1px] font-mono text-[0.92em] text-primary-ink"
            >
              {p.text}
            </code>
          )
        // 保留换行
        return (
          <Fragment key={i}>
            {p.text.split('\n').map((ln, j, arr) => (
              <Fragment key={j}>
                {ln}
                {j < arr.length - 1 && <br />}
              </Fragment>
            ))}
          </Fragment>
        )
      })}
    </>
  )
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  return (
    <pre className="overflow-x-auto rounded-[14px] border border-border bg-[oklch(0.255_0.008_260)] p-4 font-mono text-[13px] leading-[1.7] text-[oklch(0.965_0.003_260)] dark:bg-[oklch(0.13_0.006_260)]">
      <code>
        {highlight(code, lang).map((t, i) => (
          <span key={i} style={t.color ? { color: t.color } : undefined}>
            {t.text}
          </span>
        ))}
      </code>
    </pre>
  )
}

/**
 * 富文本：markdown=true 时按 Markdown 渲染（代码块高亮、加粗、行内代码、列表、标题），
 * 否则纯文本（保留换行）。
 */
export default function RichText({
  text,
  markdown = false,
  className = '',
}: {
  text: string
  markdown?: boolean
  className?: string
}) {
  if (!markdown) {
    return (
      <div className={className}>
        <Inline text={text} />
      </div>
    )
  }
  const blocks = parseMarkdown(text)
  return (
    <div className={`flex flex-col gap-[10px] ${className}`}>
      {blocks.map((b, i) => {
        if (b.type === 'code') return <CodeBlock key={i} code={b.code} lang={b.lang} />
        if (b.type === 'h')
          return (
            <div
              key={i}
              className={`font-bold text-text1 ${b.level <= 2 ? 'text-[17px]' : 'text-[15px]'}`}
            >
              <Inline text={b.text} />
            </div>
          )
        if (b.type === 'ul')
          return (
            <ul key={i} className="flex list-disc flex-col gap-1 pl-5">
              {b.items.map((it, j) => (
                <li key={j}>
                  <Inline text={it} />
                </li>
              ))}
            </ul>
          )
        return (
          <p key={i}>
            <Inline text={b.text} />
          </p>
        )
      })}
    </div>
  )
}
