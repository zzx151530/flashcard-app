import { describe, it, expect } from 'vitest'
import { b64encode, b64decode } from './github'

describe('UTF-8 safe base64', () => {
  it('round-trips ASCII, Chinese, code and emoji without corruption', () => {
    const samples = [
      'hi',
      '现在完成时（present perfect）',
      'optimizer.zero_grad()  # 梯度清零',
      '🔥✅ 连续 12 天',
      JSON.stringify({ a: '记住了', b: [1, 2, 3] }, null, 2),
    ]
    for (const s of samples) {
      expect(b64decode(b64encode(s))).toBe(s)
    }
  })

  it('produces standard base64 for ASCII', () => {
    expect(b64encode('hi')).toBe('aGk=')
  })
})
