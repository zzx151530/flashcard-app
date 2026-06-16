// 浏览器 Web Speech API 朗读封装。无英文语音时优雅降级（不报错）。
import { useSyncExternalStore } from 'react'

const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

let enVoice: SpeechSynthesisVoice | null = null
const listeners = new Set<() => void>()

function refresh() {
  if (!supported) return
  const vs = window.speechSynthesis.getVoices()
  const next =
    vs.find((v) => /^en[-_]us/i.test(v.lang)) ??
    vs.find((v) => /^en\b/i.test(v.lang) || /^en[-_]/i.test(v.lang)) ??
    null
  if (next !== enVoice) {
    enVoice = next
    listeners.forEach((l) => l())
  }
}

if (supported) {
  refresh()
  window.speechSynthesis.addEventListener('voiceschanged', refresh)
}

export const ttsSupported = supported
export const hasEnglishVoice = () => !!enVoice

/** 朗读英文文本；无可用英文语音返回 false。 */
export function speak(text: string): boolean {
  if (!supported || !enVoice || !text.trim()) return false
  try {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.voice = enVoice
    u.lang = enVoice.lang
    u.rate = 0.95
    window.speechSynthesis.speak(u)
    return true
  } catch {
    return false
  }
}

/** React Hook：英文语音是否可用（随 voiceschanged 更新）。 */
export function useEnglishVoice(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      // 部分浏览器需主动触发一次填充
      if (supported) window.speechSynthesis.getVoices()
      return () => listeners.delete(cb)
    },
    () => supported && !!enVoice,
    () => false,
  )
}
