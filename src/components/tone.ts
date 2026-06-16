// 学科点缀色的静态类名映射（Tailwind JIT 需要完整字面量类名）。
export type Tone = 'primary' | 'violet' | 'amber' | 'teal'

export const TONE: Record<Tone, { box: string; icon: string; text: string }> = {
  primary: {
    box: 'bg-primary/[0.12] dark:bg-primary/[0.18]',
    icon: 'text-primary',
    text: 'text-primary-ink',
  },
  violet: {
    box: 'bg-violet/[0.12] dark:bg-violet/[0.20]',
    icon: 'text-violet',
    text: 'text-violet',
  },
  amber: {
    box: 'bg-amber/[0.14] dark:bg-amber/[0.20]',
    icon: 'text-amber',
    text: 'text-amber',
  },
  teal: {
    box: 'bg-teal/[0.14] dark:bg-teal/[0.20]',
    icon: 'text-teal',
    text: 'text-teal',
  },
}
