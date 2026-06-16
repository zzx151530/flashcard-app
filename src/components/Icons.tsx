// 图标库 —— 路径逐一复刻自 UI 设计稿（lucide 风格描边图标）。
// 默认 stroke="currentColor"，颜色由外层 className/text 控制。
import type { CSSProperties } from 'react'

interface IconProps {
  size?: number
  className?: string
  strokeWidth?: number
  style?: CSSProperties
}

interface SvgProps extends IconProps {
  children: React.ReactNode
  fill?: string
  viewBox?: string
}

function Svg({
  size = 24,
  className,
  strokeWidth = 2,
  style,
  children,
  fill = 'none',
  viewBox = '0 0 24 24',
}: SvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      fill={fill}
      stroke={fill === 'none' ? 'currentColor' : 'currentColor'}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const BookOpen = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </Svg>
)

export const Pencil = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </Svg>
)

export const Flag = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
    <path d="M4 22V15" />
  </Svg>
)

export const BarChart = (p: IconProps) => (
  <Svg {...p}>
    <path d="M18 20V10" />
    <path d="M12 20V4" />
    <path d="M6 20v-4" />
  </Svg>
)

export const ChevronRight = (p: IconProps) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M9 18l6-6-6-6" />
  </Svg>
)

export const ChevronDown = (p: IconProps) => (
  <Svg strokeWidth={2.4} {...p}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
)

export const ChevronLeft = (p: IconProps) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="m15 18-6-6 6-6" />
  </Svg>
)

export const X = (p: IconProps) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Svg>
)

export const Check = (p: IconProps) => (
  <Svg strokeWidth={2.6} {...p}>
    <path d="M20 6 9 17l-5-5" />
  </Svg>
)

export const Plus = (p: IconProps) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)

export const Flame = (p: IconProps) => (
  <Svg fill="currentColor" strokeWidth={1.2} {...p}>
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  </Svg>
)

export const MessageCircle = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
  </Svg>
)

export const CodeChevrons = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 17l6-6-6-6" />
    <path d="M12 19h8" />
  </Svg>
)

export const FlameSolid = Flame

export const Refresh = (p: IconProps) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
    <path d="M3 21v-5h5" />
  </Svg>
)

export const Lightbulb = (p: IconProps) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V18h6v-1.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2Z" />
  </Svg>
)

export const Trash = (p: IconProps) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </Svg>
)

export const CheckSquare = (p: IconProps) => (
  <Svg {...p}>
    <path d="m9 11 3 3L22 4" />
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </Svg>
)

export const CheckCircle = (p: IconProps) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <path d="m9 11 3 3L22 4" />
  </Svg>
)

export const Download = (p: IconProps) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="M7 10l5 5 5-5" />
    <path d="M12 15V3" />
  </Svg>
)

export const Database = (p: IconProps) => (
  <Svg {...p}>
    <ellipse cx="12" cy="5" rx="9" ry="3" />
    <path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5" />
    <path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3" />
  </Svg>
)

export const Eye = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
)

export const EyeOff = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9.9 4.2A9.1 9.1 0 0 1 12 4c6.5 0 10 7 10 7a13.2 13.2 0 0 1-2.2 2.9" />
    <path d="M6.6 6.6A13.6 13.6 0 0 0 2 11s3.5 7 10 7a9 9 0 0 0 4.5-1.1" />
    <path d="M14 14.2a3 3 0 0 1-4.2-4.2" />
    <path d="m2 2 20 20" />
  </Svg>
)

export const ArrowUp = (p: IconProps) => (
  <Svg strokeWidth={3} {...p}>
    <path d="m6 15 6-6 6 6" />
  </Svg>
)

export const TapHint = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 11.2V6a2 2 0 1 1 4 0v5.2" />
    <path d="M13 7a2 2 0 1 1 4 0v6a7 7 0 0 1-7 7 5 5 0 0 1-5-5c0-1 .5-2 1.5-2.5" />
  </Svg>
)

export const Volume = (p: IconProps) => (
  <Svg {...p}>
    <path d="M11 4.7 6.7 8H3v8h3.7l4.3 3.3z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    <path d="M19 5a9 9 0 0 1 0 14" />
  </Svg>
)

export const Play = (p: IconProps) => (
  <Svg fill="currentColor" strokeWidth={1} {...p}>
    <path d="M6 3.5v17a1 1 0 0 0 1.5.87l13-8.5a1 1 0 0 0 0-1.74l-13-8.5A1 1 0 0 0 6 3.5z" />
  </Svg>
)

export const Search = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </Svg>
)

export const Inbox = (p: IconProps) => (
  <Svg {...p}>
    <path d="M22 12h-6l-2 3h-4l-2-3H2" />
    <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
  </Svg>
)

export const Funnel = (p: IconProps) => (
  <Svg {...p}>
    <path d="M22 3H2l8 9.46V19l4 2v-8.54z" />
  </Svg>
)

export const Undo = (p: IconProps) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M3 7v6h6" />
    <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
  </Svg>
)

export const Calendar = (p: IconProps) => (
  <Svg {...p}>
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M3 10h18M8 2v4M16 2v4" />
  </Svg>
)

export const AlertTriangle = (p: IconProps) => (
  <Svg {...p}>
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z" />
    <path d="M12 9v4M12 17h.01" />
  </Svg>
)

// 学科 → 图标 + 点缀色 token 类名映射
export type DeckVisual = {
  Icon: (p: IconProps) => JSX.Element
  /** 文字/描边色 token（tailwind 颜色名） */
  tone: 'primary' | 'violet' | 'amber' | 'teal'
}

export function deckVisual(deckId: string, idx: number): DeckVisual {
  const id = deckId.toLowerCase()
  if (id.includes('phrase') || id.includes('短语'))
    return { Icon: MessageCircle, tone: 'violet' }
  if (id.includes('pytorch')) return { Icon: FlameSolid, tone: 'teal' }
  if (id.includes('python')) return { Icon: CodeChevrons, tone: 'amber' }
  if (id.includes('grammar') || id.includes('语法') || id.includes('english'))
    return { Icon: BookOpen, tone: 'primary' }
  const fallback: DeckVisual[] = [
    { Icon: BookOpen, tone: 'primary' },
    { Icon: MessageCircle, tone: 'violet' },
    { Icon: CodeChevrons, tone: 'amber' },
    { Icon: FlameSolid, tone: 'teal' },
  ]
  return fallback[idx % fallback.length]
}
