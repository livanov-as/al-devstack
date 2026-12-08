import { useState, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { UserRole } from '../context/AuthContext'
import { useAuth } from './useAuth'
import { useLanguage } from './useLanguage'
import { IGisData, IRegionStats } from '../pages/dashboard/hooks/useWorldMap'
import { API_BASE_URL } from '../config'

export function useResetProgress(isOpen: boolean, onClose: () => void) {
  const { user } = useAuth()
  const { t } = useLanguage()
  const queryClient = useQueryClient()

  const isDemo = user?.role === UserRole.DEMO_USER

  const [selectedSector, setSelectedSector] = useState<string>('all')
  const [strictMode, setStrictMode] = useState<boolean>(false)
  const [isTogglingStrict, setIsTogglingStrict] = useState<boolean>(false)
  const [isResetting, setIsResetting] = useState<boolean>(false)
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const { data: gisData } = useQuery<
    IGisData & { strictLessonProgress?: boolean }
  >({
    queryKey: ['geo-stats'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/progress/geo-stats`, {
        credentials: 'include',
      })
      if (!res.ok) throw new Error('GIS Link Offline')
      return res.json()
    },
  })

  if (
    gisData &&
    typeof gisData.strictLessonProgress === 'boolean' &&
    !isTogglingStrict &&
    strictMode !== gisData.strictLessonProgress
  ) {
    setStrictMode(gisData.strictLessonProgress)
  }

  useEffect(() => {
    if (isOpen) {
      setFeedbackMsg(null)
      setErrorMsg(null)
    }
  }, [isOpen])

  const handleToggleStrictMode = async () => {
    if (isTogglingStrict) return

    const nextValue = !strictMode

    // Sandbox FinOps Mode: recalculate map percentages locally in RAM without Atlas mutations
    if (isDemo) {
      setStrictMode(nextValue)
      queryClient.setQueryData<IGisData>(['geo-stats'], (prev) => {
        if (!prev || !prev.regions) return prev
        const updatedRegions: Record<string, IRegionStats> = {}
        for (const [key, region] of Object.entries(prev.regions)) {
          let percentage = 0
          if (region.hasCertificate && !nextValue) {
            percentage = 100
          } else if (region.total > 0) {
            percentage = Math.min(
              100,
              Math.round((region.completed / region.total) * 100),
            )
          }
          updatedRegions[key] = { ...region, percentage }
        }
        return {
          ...prev,
          regions: updatedRegions,
          strictLessonProgress: nextValue,
        }
      })
      return
    }

    setIsTogglingStrict(true)
    setErrorMsg(null)
    setFeedbackMsg(null)

    try {
      const res = await fetch(`${API_BASE_URL}/progress/strict-mode`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ strictLessonProgress: nextValue }),
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(
          errData.message || 'Failed to update strict progress mode',
        )
      }

      setStrictMode(nextValue)
      await queryClient.invalidateQueries({ queryKey: ['geo-stats'] })
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Strict mode toggle failed.',
      )
    } finally {
      setIsTogglingStrict(false)
    }
  }

  const handleConfirmReset = async () => {
    if (isDemo || isResetting) return

    setIsResetting(true)
    setErrorMsg(null)
    setFeedbackMsg(null)

    try {
      const res = await fetch(
        `${API_BASE_URL}/progress/reset?regionId=${encodeURIComponent(selectedSector)}`,
        {
          method: 'DELETE',
          credentials: 'include',
        },
      )

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.message || 'Progress reset operation failed')
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['geo-stats'] }),
        queryClient.invalidateQueries({ queryKey: ['progress-timeline'] }),
        queryClient.invalidateQueries({ queryKey: ['activity-calendar'] }),
      ])

      setFeedbackMsg(t.resetSuccessMsg)
      window.setTimeout(() => {
        onClose()
      }, 1100)
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to reset telemetry records.',
      )
    } finally {
      setIsResetting(false)
    }
  }

  return {
    t,
    isDemo,
    selectedSector,
    setSelectedSector,
    strictMode,
    isTogglingStrict,
    isResetting,
    feedbackMsg,
    errorMsg,
    handleToggleStrictMode,
    handleConfirmReset,
  }
}
