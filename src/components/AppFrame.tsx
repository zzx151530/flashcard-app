import type { ReactNode } from 'react'
import BottomTabs from './BottomTabs'

/**
 * 应用外框：移动端满屏，桌面端居中成 ~414 宽“竖屏”。
 * 处理顶部状态栏安全区。底部 Tab 在 tabbed 模式下常驻。
 */
export default function AppFrame({
  children,
  tabs = false,
  wrongCount = 0,
  scroll = true,
}: {
  children: ReactNode
  tabs?: boolean
  wrongCount?: number
  scroll?: boolean
}) {
  return (
    <div className="flex h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden bg-bg">
      <div
        className={
          (scroll ? 'flex-1 overflow-y-auto' : 'flex flex-1 flex-col overflow-hidden') +
          ' no-scrollbar'
        }
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        {children}
      </div>
      {tabs && <BottomTabs wrongCount={wrongCount} />}
    </div>
  )
}
