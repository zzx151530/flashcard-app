import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../state/store'
import AppFrame from '../components/AppFrame'
import {
  ChevronRight,
  Flame,
  Search,
  Funnel,
  Inbox,
  deckVisual,
} from '../components/Icons'
import { TONE } from '../components/tone'
import { dateLine, greeting } from '../lib/format'
import {
  deckStats,
  homeSummary,
  unresolvedWrongCount,
  dueForecast,
} from '../state/selectors'

export default function Home() {
  const nav = useNavigate()
  const index = useStore((s) => s.index)!
  const progress = useStore((s) => s.progress)
  const settings = useStore((s) => s.settings)

  const stats = useMemo(
    () => deckStats(index, progress, settings),
    [index, progress, settings],
  )
  const summary = useMemo(() => homeSummary(stats, progress), [stats, progress])
  const wrongCount = useMemo(
    () => unresolvedWrongCount(index, progress),
    [index, progress],
  )
  const forecast = useMemo(
    () => dueForecast(index, progress, settings, 7),
    [index, progress, settings],
  )
  const tomorrow = forecast[1]?.count ?? 0
  const visibleDecks = stats.filter((d) => d.enabled)

  return (
    <AppFrame tabs wrongCount={wrongCount}>
      <div className="flex flex-col gap-[22px] px-5 pb-4 pt-3">
        {/* 快捷入口 */}
        <div className="-mb-1 flex items-center justify-end gap-1">
          <IconBtn label="搜索" onClick={() => nav('/search')}>
            <Search size={20} className="text-text2" />
          </IconBtn>
          <IconBtn label="自定义学习" onClick={() => nav('/custom')}>
            <Funnel size={19} className="text-text2" />
          </IconBtn>
          <IconBtn label="收集箱" onClick={() => nav('/inbox')}>
            <Inbox size={20} className="text-text2" />
          </IconBtn>
        </div>

        {/* 问候 */}
        <div className="flex flex-col gap-[14px]">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-[3px]">
              <span className="text-[13px] font-semibold text-text2">
                {dateLine()}
              </span>
              <span className="text-[26px] font-extrabold -tracking-[0.02em] text-text1">
                {greeting()}
              </span>
            </div>
            {summary.streak > 0 && (
              <div className="inline-flex items-center gap-[5px] rounded-full bg-hard/[0.12] py-[6px] pl-[9px] pr-[11px] dark:bg-hard/[0.18]">
                <Flame size={15} className="text-hard" />
                <span className="text-[13px] font-bold text-[oklch(0.55_0.14_55)] dark:text-[oklch(0.80_0.13_62)]">
                  连续 {summary.streak} 天
                </span>
              </div>
            )}
          </div>

          {/* 今日待复习英雄数 */}
          <div className="flex items-baseline gap-3">
            <span className="text-[60px] font-extrabold leading-[0.9] -tracking-[0.03em] text-primary">
              {summary.total}
            </span>
            <div className="flex flex-col gap-[2px] pb-1">
              <span className="text-[16px] font-bold text-text1">
                张卡片今日待复习
              </span>
              <span className="text-[13px] font-medium text-text2">
                含 {summary.fresh} 张新卡 · 已复习 {summary.reviewedToday}
              </span>
              {tomorrow > 0 && (
                <span className="text-[12px] font-medium text-text3">
                  明天到期 {tomorrow} 张
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 今日学科 */}
        <div className="flex flex-col gap-[11px]">
          <span className="pl-[2px] text-[11px] font-bold uppercase tracking-[0.08em] text-text3">
            今日学科
          </span>
          {visibleDecks.map((d, i) => {
            const { Icon, tone } = deckVisual(d.deckId, i)
            const t = TONE[tone]
            return (
              <button
                key={d.deckId}
                onClick={() => nav('/review', { state: { scope: d.deckId } })}
                className="flex w-full items-center gap-[14px] rounded-lg border border-border bg-surface p-[14px] text-left shadow-card transition-[box-shadow,transform] active:scale-[0.985] hover:shadow-raise"
              >
                <div
                  className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md ${t.box}`}
                >
                  <Icon size={22} className={t.icon} strokeWidth={2} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
                  <span className="text-[16px] font-bold text-text1">{d.name}</span>
                  <div className="flex gap-[7px]">
                    <span className="rounded-[7px] bg-primary/10 px-[9px] py-[3px] text-[12px] font-semibold text-primary-ink">
                      到期 {d.due}
                    </span>
                    <span
                      className={`rounded-[7px] bg-surface2 px-[9px] py-[3px] text-[12px] font-semibold ${
                        d.fresh > 0 ? 'text-text2' : 'text-text3'
                      }`}
                    >
                      新卡 {d.fresh}
                    </span>
                  </div>
                </div>
                <ChevronRight size={20} className="text-text3" />
              </button>
            )
          })}
        </div>

        <div className="flex-1" />

        {/* 主 CTA */}
        <button
          onClick={() => nav('/review', { state: { scope: 'all' } })}
          disabled={summary.total === 0}
          className="mb-[14px] flex h-14 w-full flex-shrink-0 items-center justify-center gap-[10px] rounded-[13px] bg-primary-solid shadow-cta transition-[background,transform] active:translate-y-[1px] disabled:opacity-50"
        >
          <span className="text-[17px] font-bold text-white">开始今日复习</span>
          <span className="rounded-full bg-white/[0.22] px-[9px] py-[2px] text-[13px] font-bold text-white">
            {summary.total}
          </span>
        </button>
      </div>
    </AppFrame>
  )
}

function IconBtn({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-surface2"
    >
      {children}
    </button>
  )
}
