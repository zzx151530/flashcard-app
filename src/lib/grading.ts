// 判分与答案归一化 —— 复刻《实现说明书》第 8 节片段。
import type { Question } from '../types'

/** 归一化：trim、小写、压缩空白、去尾标点 */
export const norm = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.。,，!！?？]$/, '')

/** 填空判分：与任一可接受答案归一化后相等 */
export const isClozeCorrect = (input: string, accepted: string[]) =>
  accepted.some((a) => norm(a) === norm(input))

/** 选择判分 */
export const isMcqCorrect = (chosen: number, answer: number) => chosen === answer

/** 取一道题的“正确答案”可读文本（用于错题集展示） */
export function answerText(q: Question): string {
  switch (q.type) {
    case 'mcq':
      return `${String.fromCharCode(65 + q.answer)}. ${q.options[q.answer]}`
    case 'cloze':
      return q.answer.join(' / ')
    case 'short':
      return q.answer
  }
}

/** 题干摘要（错题列表用） */
export function stemSummary(q: Question, max = 28): string {
  const s = q.stem.replace(/_{3,}/g, '___').trim()
  return s.length > max ? s.slice(0, max) + '…' : s
}
