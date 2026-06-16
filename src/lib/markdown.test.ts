import { describe, it, expect } from 'vitest'
import { parseMarkdown, parseInline } from './markdown'

describe('parseMarkdown', () => {
  it('parses code block / paragraph / list / heading', () => {
    const src = '# 标题\n\n一段文字\n\n```python\nx = 1\n```\n\n- a\n- b'
    const blocks = parseMarkdown(src)
    const types = blocks.map((b) => b.type)
    expect(types).toContain('h')
    expect(types).toContain('p')
    expect(types).toContain('code')
    expect(types).toContain('ul')
    const code = blocks.find((b) => b.type === 'code')
    expect(code).toMatchObject({ lang: 'python', code: 'x = 1' })
    const ul = blocks.find((b) => b.type === 'ul')
    expect(ul && ul.type === 'ul' && ul.items).toEqual(['a', 'b'])
  })

  it('treats plain text as a single paragraph', () => {
    const blocks = parseMarkdown('就是一句话。')
    expect(blocks).toHaveLength(1)
    expect(blocks[0].type).toBe('p')
  })
})

describe('parseInline', () => {
  it('splits bold and inline code', () => {
    const parts = parseInline('用 **list** 和 `tuple` 对比')
    expect(parts.some((p) => p.type === 'bold' && p.text === 'list')).toBe(true)
    expect(parts.some((p) => p.type === 'code' && p.text === 'tuple')).toBe(true)
    expect(parts.filter((p) => p.type === 'text').length).toBeGreaterThan(0)
  })
})
