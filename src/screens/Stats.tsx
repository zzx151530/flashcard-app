import { useMemo, useState } from 'react'
import { useStore } from '../state/store'
import AppFrame from '../components/AppFrame'
import { deckVisual, Refresh, Download, Database, Eye, EyeOff, ChevronRight, ArrowUp } from '../components/Icons'
import { syncTimeLabel } from '../lib/format'
import { isConfigured } from '../lib/sync'
import {
  accuracyDelta,
  accuracySpark,
  deckMastery,
  dueForecast,
  heatmap,
  isDeckEnabled,
  recentAccuracy,
  totalReviews,
  unresolvedWrongCount,
} from '../state/selectors'

const MASTERY_FILL: Record<string, string> = {
  primary: 'bg-primary',
  violet: 'bg-violet',
  amber: 'bg-amber',
  teal: 'bg-teal',
}

export default function Stats() {
  const index = useStore((s) => s.index)!
  const progress = useStore((s) => s.progress)
  const settings = useStore((s) => s.settings)
  const toggleDeck = useStore((s) => s.toggleDeck)
  const saveSettings = useStore((s) => s.saveSettings)
  const syncNow = useStore((s) => s.syncNow)
  const testConn = useStore((s) => s.testConn)
  const showToast = useStore((s) => s.showToast)
  const syncState = useStore((s) => s.sync)

  const cells = useMemo(() => heatmap(progress, 18), [progress])
  const total = useMemo(() => totalReviews(progress), [progress])
  const acc = useMemo(() => recentAccuracy(progress, 30), [progress])
  const delta = useMemo(() => accuracyDelta(progress, 30), [progress])
  const spark = useMemo(() => accuracySpark(progress, 8), [progress])
  const mastery = useMemo(() => deckMastery(index, progress), [index, progress])
  const forecast = useMemo(
    () => dueForecast(index, progress, settings, 7),
    [index, progress, settings],
  )
  const wrongCount = unresolvedWrongCount(index, progress)

  const [revealPat, setRevealPat] = useState(false)
  const [testing, setTesting] = useState(false)
  const connected = isConfigured(settings)

  function exportData() {
    const blob = new Blob([JSON.stringify(progress, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'progress.json'
    a.click()
    URL.revokeObjectURL(url)
    showToast('已导出 progress.json', 'ok')
  }

  async function onTest() {
    if (!connected) {
      showToast('请先填写 owner、仓库名与令牌', 'error')
      return
    }
    setTesting(true)
    try {
      const ok = await testConn()
      showToast(ok ? '连接成功，可读取数据仓库' : '已连接但未找到 content.json', ok ? 'ok' : 'info')
    } catch (e) {
      showToast(e instanceof Error ? e.message : '连接失败', 'error')
    } finally {
      setTesting(false)
    }
  }

  // 正确率走势折线
  const polyline = useMemo(() => {
    const pts = spark.length >= 2 ? spark : [acc.percent || 0, acc.percent || 0]
    const n = pts.length
    return pts
      .map((v, i) => {
        const x = n === 1 ? 102 : 2 + (i / (n - 1)) * 100
        const y = 6 + (1 - v / 100) * 32
        return `${x.toFixed(0)},${y.toFixed(0)}`
      })
      .join(' ')
  }, [spark, acc.percent])
  const lastPt = polyline.split(' ').slice(-1)[0]?.split(',') ?? ['102', '6']

  return (
    <AppFrame tabs wrongCount={wrongCount}>
      <div className="flex flex-col gap-6 px-5 pb-[22px] pt-1">
        <span className="text-[26px] font-extrabold -tracking-[0.02em] text-text1">
          统计
        </span>

        {/* 热力图 */}
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-text3">
              最近 18 周复习量
            </span>
            <span className="text-[12px] font-semibold text-text2">
              共 {total.toLocaleString()} 张
            </span>
          </div>
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-card">
            <div
              className="grid justify-start gap-[3px]"
              style={{ gridAutoFlow: 'column', gridTemplateRows: 'repeat(7,1fr)' }}
            >
              {cells.map((c, i) => (
                <div
                  key={i}
                  className="h-3 w-3 rounded-[3px]"
                  style={{ background: `oklch(var(--heat-${c.level}))` }}
                  title={`${c.date} · ${c.count} 张`}
                />
              ))}
            </div>
            <div className="flex items-center justify-end gap-[6px]">
              <span className="text-[11px] text-text3">少</span>
              {[0, 1, 2, 3, 4].map((l) => (
                <span
                  key={l}
                  className="h-[11px] w-[11px] rounded-[3px]"
                  style={{ background: `oklch(var(--heat-${l}))` }}
                />
              ))}
              <span className="text-[11px] text-text3">多</span>
            </div>
          </div>
        </section>

        {/* 正确率 */}
        <div className="flex items-center justify-between rounded-lg border border-border bg-surface p-[18px] shadow-card">
          <div className="flex flex-col gap-[5px]">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-text3">
              近 30 题正确率
            </span>
            <div className="flex items-baseline gap-[9px]">
              <span className="text-[38px] font-extrabold leading-none -tracking-[0.02em] text-text1">
                {acc.percent}
                <span className="text-[22px]">%</span>
              </span>
              {delta !== null && delta !== 0 && (
                <span
                  className={`inline-flex items-center gap-[3px] text-[13px] font-bold ${
                    delta > 0 ? 'text-good-ink' : 'text-again-ink'
                  }`}
                >
                  <ArrowUp
                    size={13}
                    className={delta > 0 ? 'text-good' : 'rotate-180 text-again'}
                  />
                  {Math.abs(delta)}%
                </span>
              )}
            </div>
          </div>
          <svg width="104" height="44" viewBox="0 0 104 44" fill="none" preserveAspectRatio="none">
            <polyline
              points={polyline}
              stroke="oklch(var(--primary))"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={lastPt[0]} cy={lastPt[1]} r="3.5" fill="oklch(var(--primary))" />
          </svg>
        </div>

        {/* 到期预测 */}
        <section className="flex flex-col gap-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-text3">
            未来 7 天到期
          </span>
          <Forecast data={forecast} />
        </section>

        {/* 学科掌握度 */}
        <section className="flex flex-col gap-[13px]">
          <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-text3">
            学科掌握度
          </span>
          {mastery.map((m, i) => {
            const tone = deckVisual(m.deckId, i).tone
            return (
              <div key={m.deckId} className="flex flex-col gap-2">
                <div className="flex justify-between">
                  <span className="text-[14px] font-semibold text-text1">{m.name}</span>
                  <span className="text-[14px] font-bold text-text2">{m.percent}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[oklch(0.94_0.004_255)] dark:bg-[oklch(0.30_0.008_260)]">
                  <div
                    className={`h-full rounded-full ${MASTERY_FILL[tone]}`}
                    style={{ width: `${m.percent}%` }}
                  />
                </div>
              </div>
            )
          })}
        </section>

        <div className="h-px bg-border" />
        <span className="-mt-1 text-[26px] font-extrabold -tracking-[0.02em] text-text1">
          设置
        </span>

        {/* 学习的学科 */}
        <section className="flex flex-col gap-[9px]">
          <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-text3">
            学习的学科
          </span>
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            {index.content.decks.map((d, i) => {
              const on = isDeckEnabled(settings, d.id)
              return (
                <div
                  key={d.id}
                  className={`flex items-center justify-between px-4 py-[14px] ${
                    i < index.content.decks.length - 1 ? 'border-b border-divider' : ''
                  }`}
                >
                  <span
                    className={`text-[15px] font-semibold ${on ? 'text-text1' : 'text-text2'}`}
                  >
                    {d.name}
                  </span>
                  <Switch on={on} onClick={() => toggleDeck(d.id)} />
                </div>
              )
            })}
          </div>
        </section>

        {/* 作答模式 */}
        <section className="flex flex-col gap-[9px]">
          <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-text3">
            作答模式
          </span>
          <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-4 py-[14px]">
            <div className="flex flex-col gap-[2px]">
              <span className="text-[15px] font-semibold text-text1">写出来再比对</span>
              <span className="text-[12px] text-text3">
                有参考答案的卡先输入再翻面（其余仍为翻面卡）
              </span>
            </div>
            <Switch
              on={!!settings.writeMode}
              onClick={() => void saveSettings({ writeMode: !settings.writeMode })}
            />
          </div>
        </section>

        {/* 同步与数据 */}
        <section className="flex flex-col gap-[9px]">
          <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-text3">
            同步与数据
          </span>
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <button
              onClick={() => void syncNow(false)}
              className="flex w-full items-center gap-[13px] border-b border-divider px-4 py-[14px] text-left"
            >
              <div className="flex h-[34px] w-[34px] flex-shrink-0 items-center justify-center rounded-[10px] bg-primary/10">
                <Refresh size={18} className="text-primary" />
              </div>
              <div className="flex flex-1 flex-col gap-[2px]">
                <span className="text-[15px] font-semibold text-text1">立即同步</span>
                <span className="text-[12px] text-text3">
                  上次同步 {syncTimeLabel(progress.lastSync)}
                </span>
              </div>
              <span className="text-[13px] font-bold text-primary-ink">
                {syncState.status === 'syncing' ? '同步中…' : '同步'}
              </span>
            </button>
            <button
              onClick={exportData}
              className="flex w-full items-center gap-[13px] px-4 py-[14px] text-left"
            >
              <div className="flex h-[34px] w-[34px] flex-shrink-0 items-center justify-center rounded-[10px] bg-surface2">
                <Download size={18} className="text-text2" />
              </div>
              <div className="flex flex-1 flex-col gap-[2px]">
                <span className="text-[15px] font-semibold text-text1">数据导出</span>
                <span className="text-[12px] text-text3">导出为 JSON</span>
              </div>
              <ChevronRight size={19} className="text-text3" />
            </button>
          </div>
        </section>

        {/* 连接数据仓库 */}
        <section className="flex flex-col gap-[9px]">
          <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-text3">
            连接数据仓库
          </span>
          <div className="flex flex-col gap-[14px] rounded-lg border border-border bg-surface p-4">
            <div className="flex items-center gap-[13px]">
              <div className="flex h-[34px] w-[34px] flex-shrink-0 items-center justify-center rounded-[10px] bg-surface2">
                <Database size={18} className="text-text1" />
              </div>
              <div className="flex flex-1 flex-col gap-[2px]">
                <span className="text-[15px] font-semibold text-text1">GitHub 仓库</span>
                <span className="text-[12px] text-text3">学习数据备份至私有仓库</span>
              </div>
              <span
                className={`inline-flex items-center gap-[5px] rounded-full px-[10px] py-1 ${
                  connected
                    ? 'bg-good/[0.12] dark:bg-good/[0.18]'
                    : 'bg-surface2'
                }`}
              >
                <span
                  className={`h-[7px] w-[7px] rounded-full ${connected ? 'bg-good' : 'bg-text3'}`}
                />
                <span
                  className={`text-[12px] font-bold ${connected ? 'text-good-ink' : 'text-text3'}`}
                >
                  {connected ? '已连接' : '未连接'}
                </span>
              </span>
            </div>

            <Field
              label="仓库所有者 (owner)"
              value={settings.owner}
              placeholder="your-github-id"
              onChange={(v) => void saveSettings({ owner: v.trim() })}
            />
            <Field
              label="私有仓库名"
              value={settings.repo}
              placeholder="flashcard-data"
              onChange={(v) => void saveSettings({ repo: v.trim() })}
            />

            <div className="flex flex-col gap-[7px]">
              <span className="text-[12px] font-semibold text-text2">
                访问令牌 (Access Token)
              </span>
              <div className="flex h-[46px] items-center gap-[10px] rounded-md border border-border bg-field px-[14px]">
                <input
                  type={revealPat ? 'text' : 'password'}
                  value={settings.pat}
                  onChange={(e) => void saveSettings({ pat: e.target.value.trim() })}
                  placeholder="ghp_xxxxxxxx"
                  autoComplete="off"
                  spellCheck={false}
                  className="flex-1 bg-transparent font-mono text-[14px] tracking-[0.04em] text-text1 outline-none placeholder:text-text3"
                />
                <button onClick={() => setRevealPat((r) => !r)} aria-label="显示/隐藏令牌">
                  {revealPat ? (
                    <EyeOff size={18} className="text-text3" />
                  ) : (
                    <Eye size={18} className="text-text3" />
                  )}
                </button>
              </div>
              <span className="text-[12px] leading-[1.5] text-text3">
                令牌仅保存在本机，用于读写你的私有仓库。请使用仅授权该数据仓库 Contents 读写的细粒度
                PAT。
              </span>
            </div>

            <button
              onClick={onTest}
              disabled={testing}
              className="h-[46px] rounded-md bg-primary/10 text-[14px] font-bold text-primary-ink disabled:opacity-50"
            >
              {testing ? '测试中…' : '测试连接'}
            </button>
          </div>
        </section>
      </div>
    </AppFrame>
  )
}

function Switch({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      role="switch"
      aria-checked={on}
      className={`flex h-7 w-[46px] items-center rounded-full p-[3px] transition-colors ${
        on ? 'justify-end bg-primary' : 'justify-start bg-[oklch(var(--switch-off))]'
      }`}
    >
      <span className="h-[22px] w-[22px] rounded-full bg-white shadow-[0_1px_3px_oklch(0.2_0.01_260_/_0.3)]" />
    </button>
  )
}

function Field({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string
  value: string
  placeholder: string
  onChange: (v: string) => void
}) {
  return (
    <div className="flex flex-col gap-[7px]">
      <span className="text-[12px] font-semibold text-text2">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        className="h-[46px] rounded-md border border-border bg-field px-[14px] text-[14px] text-text1 outline-none placeholder:text-text3 focus:border-primary focus:ring-[3px] focus:ring-primary/15"
      />
    </div>
  )
}

const WEEK = ['日', '一', '二', '三', '四', '五', '六']

function Forecast({ data }: { data: { date: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.count))
  return (
    <div className="flex items-end justify-between gap-2 rounded-lg border border-border bg-surface p-4 shadow-card">
      {data.map((d, i) => {
        const [y, m, day] = d.date.split('-').map(Number)
        const wd = new Date(y, m - 1, day).getDay()
        const label = i === 0 ? '今' : i === 1 ? '明' : `周${WEEK[wd]}`
        const h = Math.round((d.count / max) * 56)
        return (
          <div key={d.date} className="flex flex-1 flex-col items-center gap-[6px]">
            <span className="text-[11px] font-bold text-text2">{d.count || ''}</span>
            <div className="flex h-[56px] w-full items-end justify-center">
              <div
                className={`w-[60%] rounded-[4px] ${d.count ? 'bg-primary' : 'bg-border'}`}
                style={{ height: `${d.count ? Math.max(6, h) : 4}px` }}
              />
            </div>
            <span className="text-[11px] text-text3">{label}</span>
          </div>
        )
      })}
    </div>
  )
}
