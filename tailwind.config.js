/** @type {import('tailwindcss').Config} */
// 颜色全部来自《学习小卡 · 设计系统》的 oklch token，存为 CSS 变量（仅含 L C H 三元组），
// 在 index.css 的 :root 与 prefers-color-scheme:dark 下切换，这里包成 oklch(... / <alpha-value>)，
// 以便同时支持 `bg-primary` 与 `bg-primary/10` 透明度写法。
const c = (v) => `oklch(var(${v}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'media',
  theme: {
    extend: {
      colors: {
        // 中性
        bg: c('--bg'),
        surface: c('--surface'),
        surface2: c('--surface-2'),
        border: c('--border'),
        divider: c('--divider'),
        field: c('--field'),
        text1: c('--text-1'),
        text2: c('--text-2'),
        text3: c('--text-3'),
        tabbar: c('--tabbar'),
        // 主色
        primary: c('--primary'), // 激活/图标/英雄数字
        'primary-ink': c('--primary-ink'), // 浅蓝底上的文字
        'primary-solid': c('--primary-solid'), // 实心按钮底色（深浅一致）
        // 四向评分语义色
        again: c('--again'),
        'again-ink': c('--again-ink'),
        hard: c('--hard'),
        good: c('--good'),
        'good-ink': c('--good-ink'),
        easy: c('--easy'),
        // 学科点缀色
        violet: c('--violet'),
        amber: c('--amber'),
        teal: c('--teal'),
      },
      fontFamily: {
        sans: [
          'Manrope',
          '-apple-system',
          'BlinkMacSystemFont',
          'PingFang SC',
          'Hiragino Sans GB',
          'Noto Sans SC',
          'system-ui',
          'sans-serif',
        ],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        sm: '6px',
        DEFAULT: '8px',
        md: '12px',
        lg: '16px',
        xl: '20px',
        '2xl': '20px',
        device: '42px',
      },
      boxShadow: {
        card: '0 1px 2px oklch(0.2 0.01 260 / 0.04)',
        soft: '0 2px 10px oklch(0.2 0.01 260 / 0.05)',
        raise: '0 4px 14px oklch(0.2 0.01 260 / 0.08)',
        float: '0 12px 34px oklch(0.2 0.01 260 / 0.10)',
        cta: '0 6px 18px oklch(0.56 0.145 254 / 0.32)',
      },
    },
  },
  plugins: [],
}
