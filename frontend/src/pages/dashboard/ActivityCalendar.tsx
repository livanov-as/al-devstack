import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '../../hooks/useLanguage'
import { API_BASE_URL } from '../../config'

// Explicit type layout definition for the sequential calendar day segment
interface CalendarDay {
  date: string
  count: number
}

export default function ActivityCalendar() {
  const { t, lang } = useLanguage()

  // Automatically detect browser timezone to prevent localized date shifting
  const clientTimezone = useMemo(() => {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  }, [])

  // Integrated TanStack useQuery for smart caching of the 31-day activity matrix
  const { data: activityMap = {}, isLoading } = useQuery<
    Record<string, number>
  >({
    queryKey: ['activity-calendar', clientTimezone],
    queryFn: async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/progress/calendar?timezone=${encodeURIComponent(clientTimezone)}`,
          {
            credentials: 'include',
          },
        )
        if (!res.ok) throw new Error('Calendar API Link Offline')
        const json = await res.json()

        // Enforce safe payload mapping validation: { "YYYY-MM-DD": count }
        if (json && typeof json === 'object' && !Array.isArray(json)) {
          return json as Record<string, number>
        }
        return {}
      } catch (err) {
        console.warn('Telemetry server unreachable, fallback empty state:', err)
        return {}
      }
    },
    placeholderData: {}, // Safe static hydration fallback barrier
  })

  // Generate a flat sequential array tracking exactly the last 31 days
  const calendarDays = useMemo<CalendarDay[]>(() => {
    const result: CalendarDay[] = []
    const totalTargetDays = 31
    const today = new Date()

    for (let i = totalTargetDays - 1; i >= 0; i--) {
      const targetDate = new Date()
      targetDate.setDate(today.getDate() - i)

      // Normalize date objects into static YYYY-MM-DD keys respecting local timezone offsets
      const offset = targetDate.getTimezoneOffset()
      const localZoneDate = new Date(targetDate.getTime() - offset * 60 * 1000)
      const dateStringKey = localZoneDate.toISOString().split('T')[0]
      const taskCount = activityMap[dateStringKey] || 0

      result.push({ date: dateStringKey, count: taskCount })
    }
    return result
  }, [activityMap])

  const formatTaskCount = (count: number): string => {
    if (count === 0) return t.noTasks
    if (lang === 'ru') {
      const mod10 = count % 10
      const mod100 = count % 100
      if (mod10 === 1 && mod100 !== 11) return `${count} ${t.taskSingular}`
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
        return `${count} ${t.taskFew}`
      }
      return `${count} ${t.tasks}`
    }
    return `${count} ${count === 1 ? t.taskSingular : t.tasks}`
  }

  // Cyberpunk design system matrix color tiers
  const getColorClass = (count: number): string => {
    if (count === 0) return 'bg-slate-800 border-slate-700/40'
    if (count <= 2) return 'bg-emerald-900 border-emerald-800'
    if (count <= 5) return 'bg-emerald-700 border-emerald-600'
    if (count <= 7) return 'bg-emerald-500 border-emerald-400'
    return 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.4)] border-emerald-300' // 8+ concurrent tasks
  }

  if (isLoading) {
    return (
      <div className="flex h-32 w-full items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60">
        <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-emerald-500" />
      </div>
    )
  }

  return (
    <div className="w-full rounded-xl border border-slate-800/80 bg-slate-900/60 p-5 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-xs font-semibold tracking-wide text-slate-200 uppercase">
            {t.activityCalendarTitle}
          </h3>
          <p className="text-[11px] text-slate-400">
            {t.activityCalendarSubtitle}
          </p>
        </div>
        {/* Compact dashboard timeline footprint indicator */}
        <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-950/80 px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider whitespace-nowrap text-emerald-300 uppercase">
          {t.activityCalendarBadge}
        </span>
      </div>

      {/* Grid wrapper with hidden scrollbars for clean responsive mobile visualization */}
      <div className="mt-5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex min-w-max gap-0.5 sm:gap-1">
          {calendarDays.map((day) => (
            <div
              key={day.date}
              title={`${day.date}: ${formatTaskCount(day.count)}`}
              className={`h-1.5 w-1.5 cursor-pointer rounded-xs border transition-transform duration-150 hover:z-10 hover:scale-125 sm:h-3 sm:w-3 ${getColorClass(day.count)}`}
            />
          ))}
        </div>
      </div>

      {/* Cyberpunk synchronization status matrix legend footprint */}
      <div className="mt-4 flex items-center justify-end gap-1.5 font-mono text-[10px] text-slate-400">
        <span>{t.less}</span>
        <div className="h-2.5 w-2.5 rounded-xs border border-slate-700/50 bg-slate-800" />
        <div className="h-2.5 w-2.5 rounded-xs bg-emerald-900" />
        <div className="h-2.5 w-2.5 rounded-xs bg-emerald-700" />
        <div className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
        <div className="h-2.5 w-2.5 rounded-xs bg-emerald-400 shadow-[0_0_5px_rgba(52,211,153,0.5)]" />
        <span>{t.more}</span>
      </div>
    </div>
  )
}
