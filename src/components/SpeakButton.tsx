import { Volume } from './Icons'
import { useEnglishVoice, speak } from '../lib/tts'

/** 朗读按钮：无英文语音包时置灰并提示。 */
export default function SpeakButton({
  text,
  size = 18,
  className = '',
}: {
  text: string
  size?: number
  className?: string
}) {
  const available = useEnglishVoice()
  return (
    <button
      type="button"
      disabled={!available}
      onClick={(e) => {
        e.stopPropagation()
        speak(text)
      }}
      title={available ? '朗读' : '该设备无英文语音'}
      aria-label={available ? '朗读' : '该设备无英文语音'}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
        available
          ? 'text-primary hover:bg-primary/10'
          : 'cursor-not-allowed text-text3 opacity-50'
      } ${className}`}
    >
      <Volume size={size} />
    </button>
  )
}
