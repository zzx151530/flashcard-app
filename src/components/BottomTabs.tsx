import { useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, Pencil, Flag, BarChart } from './Icons'

type Tab = {
  path: string
  label: string
  Icon: typeof BookOpen
  badge?: boolean
}

const TABS: Tab[] = [
  { path: '/', label: '学习', Icon: BookOpen },
  { path: '/quiz', label: '刷题', Icon: Pencil },
  { path: '/wrong', label: '错题', Icon: Flag, badge: true },
  { path: '/stats', label: '统计', Icon: BarChart },
]

export default function BottomTabs({ wrongCount = 0 }: { wrongCount?: number }) {
  const nav = useNavigate()
  const { pathname } = useLocation()

  const isActive = (path: string) =>
    path === '/' ? pathname === '/' : pathname.startsWith(path)

  return (
    <nav
      className="flex flex-shrink-0 justify-between border-t border-border bg-tabbar px-[14px] pt-[9px]"
      style={{ paddingBottom: 'max(24px, calc(9px + env(safe-area-inset-bottom)))' }}
    >
      {TABS.map(({ path, label, Icon, badge }) => {
        const active = isActive(path)
        return (
          <button
            key={path}
            onClick={() => nav(path)}
            className="flex flex-1 flex-col items-center gap-[5px] bg-transparent"
          >
            <span className="relative">
              <Icon
                size={24}
                className={active ? 'text-primary' : 'text-text3'}
              />
              {badge && wrongCount > 0 && (
                <span className="absolute -right-[9px] -top-[5px] flex h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-tabbar bg-again px-1 text-[10px] font-bold text-white">
                  {wrongCount > 99 ? '99+' : wrongCount}
                </span>
              )}
            </span>
            <span
              className={
                active
                  ? 'text-[11px] font-bold text-primary'
                  : 'text-[11px] font-medium text-text3'
              }
            >
              {label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
