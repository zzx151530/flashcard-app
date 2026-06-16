import { useStore } from '../state/store'
import { Check, X, Refresh } from './Icons'

export default function Toast() {
  const toast = useStore((s) => s.toast)
  if (!toast) return null
  const Icon = toast.tone === 'ok' ? Check : toast.tone === 'error' ? X : Refresh
  const ring =
    toast.tone === 'ok'
      ? 'text-good'
      : toast.tone === 'error'
        ? 'text-again'
        : 'text-primary'
  return (
    <div className="pointer-events-none fixed inset-x-0 z-50 flex justify-center"
      style={{ bottom: 'calc(96px + env(safe-area-inset-bottom))' }}>
      <div className="animate-fade-in pointer-events-auto flex max-w-[88%] items-center gap-2 rounded-device bg-text1 px-4 py-2.5 shadow-float">
        <Icon size={16} className={ring} strokeWidth={2.6} />
        <span className="text-[13px] font-semibold text-bg">{toast.text}</span>
      </div>
    </div>
  )
}
