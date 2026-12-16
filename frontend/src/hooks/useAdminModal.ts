import { useState, useEffect, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { UserRole } from '../context/AuthContext'
import { useAuth } from './useAuth'
import { useLanguage } from './useLanguage'
import { API_BASE_URL } from '../config'

export interface DailyActivityPoint {
  date: string
  count: number
}

export interface AdminUserRow {
  username: string
  role: UserRole
  taskCount: number
  dailyActivity7d?: DailyActivityPoint[]
  createdAt: string
  lastActiveAt: string
}

export interface AdminTelemetryResponse {
  isSandbox: boolean
  redisStatus?: 'CONNECTED' | 'FALLBACK'
  finops: {
    activeUserSlots: number
    maxUserSlots: number
    totalUsers: number
    totalProgressDocs: number
    totalCertificateDocs: number
    clusterStatus: string
  }
  users: AdminUserRow[]
}

export function useAdminModal(isOpen: boolean) {
  const { user } = useAuth()
  const { t } = useLanguage()
  const queryClient = useQueryClient()

  const isDemo = user?.role === UserRole.DEMO_USER

  const [isFlushing, setIsFlushing] = useState<boolean>(false)
  const [busyUser, setBusyUser] = useState<string | null>(null)
  const [syncModes, setSyncModes] = useState<
    Record<string, 'INCREMENTAL' | 'TOTAL'>
  >({})
  const [syncingUsers, setSyncingUsers] = useState<Record<string, number>>({})
  const baselineCountsRef = useRef<Record<string, number>>({})
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<string | null>(
    null,
  )
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const hasActiveSyncs = Object.keys(syncingUsers).length > 0

  const {
    data: adminData,
    isLoading,
    refetch,
  } = useQuery<AdminTelemetryResponse>({
    queryKey: ['admin-users-telemetry'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin/users`, {
        credentials: 'include',
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.message || 'Failed to load admin telemetry')
      }
      return res.json()
    },
    enabled: isOpen,
    refetchInterval: isOpen && hasActiveSyncs ? 10000 : false,
  })

  const { data: lastSyncEvent } = useQuery<{
    targetUsername: string
    timestamp: number
  } | null>({
    queryKey: ['telemetry-sync-event'],
    queryFn: () => null,
    enabled: false,
  })

  useEffect(() => {
    if (!hasActiveSyncs || !adminData?.users) return

    setSyncingUsers((prev) => {
      let changed = false
      const next = { ...prev }
      const now = Date.now()

      for (const [targetName, startedAt] of Object.entries(prev)) {
        const row = adminData.users.find((u) => u.username === targetName)
        const baseline = baselineCountsRef.current[targetName]
        const isLocalHost =
          window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1'
        const maxTimeoutMs = isLocalHost
          ? 4.5 * 60 * 1000
          : row?.role === UserRole.ADMIN
            ? 20 * 60 * 1000
            : 5 * 60 * 1000

        const countChanged =
          row !== undefined &&
          baseline !== undefined &&
          row.taskCount !== baseline
        const wsCompleted =
          Boolean(lastSyncEvent) &&
          lastSyncEvent!.timestamp >= startedAt &&
          (lastSyncEvent!.targetUsername === targetName ||
            lastSyncEvent!.targetUsername === 'ALL')
        const isTimedOut = now - startedAt > maxTimeoutMs

        if (!row || countChanged || wsCompleted || isTimedOut) {
          delete next[targetName]
          delete baselineCountsRef.current[targetName]
          changed = true
        }
      }

      if (changed) {
        setFeedbackMsg(null)
        return next
      }

      return prev
    })
  }, [adminData, hasActiveSyncs, lastSyncEvent])

  useEffect(() => {
    if (isOpen) {
      setFeedbackMsg(null)
      setErrorMsg(null)
      setConfirmDeleteUser(null)
    }
  }, [isOpen])

  const setUserSyncMode = (username: string, mode: 'INCREMENTAL' | 'TOTAL') => {
    setSyncModes((prev) => ({
      ...prev,
      [username]: mode,
    }))
  }

  const handleFlushCache = async () => {
    if (isDemo || isFlushing) return
    setIsFlushing(true)
    setErrorMsg(null)
    setFeedbackMsg(null)

    try {
      const res = await fetch(`${API_BASE_URL}/admin/cache-flush`, {
        method: 'POST',
        credentials: 'include',
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.message || 'Cache flush failed')
      }

      await queryClient.invalidateQueries({ queryKey: ['geo-stats'] })
      setFeedbackMsg(t.adminCacheFlushedMsg)
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to flush GIS cache.',
      )
    } finally {
      setIsFlushing(false)
    }
  }

  const handleForceSync = async (targetUsername: string) => {
    if (isDemo || busyUser || syncingUsers[targetUsername]) return
    const selectedMode = syncModes[targetUsername] || 'INCREMENTAL'
    setBusyUser(targetUsername)
    setErrorMsg(null)
    setFeedbackMsg(null)

    const currentRow = adminData?.users.find(
      (u) => u.username === targetUsername,
    )
    baselineCountsRef.current[targetUsername] = currentRow?.taskCount ?? 0

    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/users/${encodeURIComponent(targetUsername)}/sync`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ mode: selectedMode }),
        },
      )

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.message || 'Manual sync dispatch failed')
      }

      setSyncingUsers((prev) => ({
        ...prev,
        [targetUsername]: Date.now(),
      }))
      setFeedbackMsg(
        `${t.adminSyncDispatchedMsg} "${targetUsername}" (${selectedMode === 'TOTAL' ? 'TOT' : 'INC'}).`,
      )
    } catch (err: unknown) {
      delete baselineCountsRef.current[targetUsername]
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to dispatch parser sync.',
      )
    } finally {
      setBusyUser(null)
    }
  }

  const handleToggleRole = async (targetRow: AdminUserRow) => {
    if (isDemo || busyUser) return
    const nextRole =
      targetRow.role === UserRole.ADMIN ? UserRole.USER : UserRole.ADMIN

    setBusyUser(targetRow.username)
    setErrorMsg(null)
    setFeedbackMsg(null)

    try {
      const res = await fetch(`${API_BASE_URL}/auth/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          username: targetRow.username,
          role: nextRole,
        }),
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.message || 'Role mutation failed')
      }

      await refetch()
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update user role.',
      )
    } finally {
      setBusyUser(null)
    }
  }

  const handleDeleteUser = async (targetUsername: string) => {
    if (isDemo || busyUser) return

    if (confirmDeleteUser !== targetUsername) {
      setConfirmDeleteUser(targetUsername)
      return
    }

    setBusyUser(targetUsername)
    setConfirmDeleteUser(null)
    setErrorMsg(null)
    setFeedbackMsg(null)

    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/users/${encodeURIComponent(targetUsername)}`,
        {
          method: 'DELETE',
          credentials: 'include',
        },
      )

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.message || 'Cascade user deletion failed')
      }

      await refetch()
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete user.')
    } finally {
      setBusyUser(null)
    }
  }

  const formatTasksLabel = (count: number): string => {
    const mod10 = count % 10
    const mod100 = count % 100
    if (mod10 === 1 && mod100 !== 11) {
      return `${count} ${t.taskSingular}`
    }
    if (t.taskFew && mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
      return `${count} ${t.taskFew}`
    }
    return `${count} ${t.tasks}`
  }

  return {
    user,
    t,
    isDemo,
    adminData,
    isLoading,
    isFlushing,
    busyUser,
    syncModes,
    syncingUsers,
    confirmDeleteUser,
    feedbackMsg,
    errorMsg,
    setUserSyncMode,
    handleFlushCache,
    handleForceSync,
    handleToggleRole,
    handleDeleteUser,
    formatTasksLabel,
  }
}
