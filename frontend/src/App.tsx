import {
  Component,
  ErrorInfo,
  ReactNode,
  Suspense,
  lazy,
  useEffect,
  useState,
} from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import LanguageProvider from './context/LanguageProvider'
import AuthProvider from './context/AuthProvider'
import { UserRole } from './context/AuthContext'
import { useAuth } from './hooks/useAuth'
import ProtectedRoute from './components/ProtectedRoute'
import AuthForm from './components/AuthForm'
import { useLanguage } from './hooks/useLanguage'
import LanguageToggle from './components/ui/LanguageToggle'
import ActivityCalendar from './pages/dashboard/ActivityCalendar'
import TaskTimeline from './pages/dashboard/TaskTimeline'
import WorldMap from './pages/dashboard/WorldMap'
import CertificatesGrid from './pages/dashboard/CertificatesGrid'
import { IGisData } from './pages/dashboard/hooks/useWorldMap'
import { API_BASE_URL } from './config'
import { Bot, LogOut, Radio, RotateCcw, Shield } from 'lucide-react'

const AiInterviewerModal = lazy(() => import('./components/AiInterviewerModal'))
const ResetProgressModal = lazy(() => import('./components/ResetProgressModal'))
const AdminModal = lazy(() => import('./components/AdminModal'))

const WS_SERVER_URL = import.meta.env.DEV
  ? 'http://localhost:5000'
  : window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1'
    ? window.location.origin
    : 'https://al-devstack-production.up.railway.app'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
  }

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Telemetry UX Runtime Exception caught:', error, errorInfo)
  }

  public render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="flex h-full min-h-65 w-full flex-col items-center justify-center rounded-xl border border-rose-950/40 bg-rose-950/5 p-6 text-center backdrop-blur-md">
            <span className="font-mono text-xs font-bold tracking-widest text-rose-400 uppercase">
              // System Error Boundary Triggered
            </span>
            <p className="mt-2 font-mono text-[11px] text-slate-400">
              An unexpected runtime crash occurred within this dashboard
              cluster.
            </p>
          </div>
        )
      )
    }

    return this.props.children
  }
}

function Header() {
  const { t } = useLanguage()
  const { logout, user } = useAuth()
  const [isResetOpen, setIsResetOpen] = useState<boolean>(false)
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false)
  const [isAiOpen, setIsAiOpen] = useState<boolean>(false)

  const canAccessAdmin =
    user?.role === UserRole.ADMIN || user?.role === UserRole.DEMO_USER
  const isDemo = user?.role === UserRole.DEMO_USER

  return (
    <>
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/50 px-4 py-4 backdrop-blur-md md:px-6">
        <div className="flex shrink-0 items-center gap-3">
          <span className="font-mono text-xl font-black tracking-wider whitespace-nowrap text-emerald-400">
            al-devstack
          </span>
          <span className="hidden rounded-full border border-slate-700/50 bg-slate-800 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-tight text-slate-400 uppercase sm:inline">
            dashboard
          </span>
          {user && (
            <span className="hidden rounded-md border border-emerald-500/20 bg-emerald-950/60 px-2 py-0.5 font-mono text-[10px] whitespace-nowrap text-emerald-300 xl:inline">
              // {user.username} ({user.role})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {canAccessAdmin && (
            <button
              type="button"
              aria-label={t.adminBtnHeader}
              onClick={() => setIsAdminOpen(true)}
              className="flex cursor-pointer items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-xs font-semibold text-emerald-400 transition-all duration-200 hover:border-emerald-400 hover:bg-emerald-500/20 active:scale-95"
            >
              <Shield className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.adminBtnHeader}</span>
              {isDemo && (
                <span className="py-0.2 hidden rounded bg-amber-500/20 px-1 text-[9px] font-bold text-amber-300 sm:inline">
                  {t.adminReadOnlyBadge}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            aria-label={t.aiBtnHeader}
            onClick={() => setIsAiOpen(true)}
            className="flex cursor-pointer items-center gap-1.5 rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5 font-mono text-xs font-semibold text-sky-400 transition-all duration-200 hover:border-sky-400 hover:bg-sky-500/20 active:scale-95"
          >
            <Bot className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.aiBtnHeader}</span>
          </button>

          <button
            type="button"
            aria-label={t.resetBtnHeader}
            onClick={() => setIsResetOpen(true)}
            className="flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-300 transition-all duration-200 hover:border-amber-500/50 hover:text-amber-400 active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.resetBtnHeader}</span>
          </button>

          <LanguageToggle />

          <button
            type="button"
            onClick={() => logout()}
            title={t.logoutTooltip}
            aria-label={t.logoutTooltip}
            className="flex cursor-pointer items-center justify-center rounded-md border border-slate-700 bg-slate-800 p-1.5 text-slate-400 transition-all duration-200 hover:border-rose-500/50 hover:text-rose-400 active:scale-95"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <Suspense fallback={null}>
        {isAiOpen && (
          <AiInterviewerModal
            isOpen={isAiOpen}
            onClose={() => setIsAiOpen(false)}
          />
        )}

        {isResetOpen && (
          <ResetProgressModal
            isOpen={isResetOpen}
            onClose={() => setIsResetOpen(false)}
          />
        )}

        {canAccessAdmin && isAdminOpen && (
          <AdminModal
            isOpen={isAdminOpen}
            onClose={() => setIsAdminOpen(false)}
          />
        )}
      </Suspense>
    </>
  )
}

function DashboardContent() {
  const { t } = useLanguage()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [syncProgress, setSyncProgress] = useState<number>(0)
  const [isCompletingSync, setIsCompletingSync] = useState<boolean>(false)
  const [isDemoReplayActive, setIsDemoReplayActive] = useState<boolean>(
    () =>
      user?.role === UserRole.DEMO_USER &&
      sessionStorage.getItem('al_demo_replay') === '1',
  )

  // Read cached GIS sync state from React Query with a 10s safety polling fallback while syncing
  const { data: gisData } = useQuery<IGisData>({
    queryKey: ['geo-stats'],
    queryFn: async () => {
      const prevData = queryClient.getQueryData<IGisData>(['geo-stats'])
      const res = await fetch(`${API_BASE_URL}/progress/geo-stats`, {
        credentials: 'include',
      })
      if (!res.ok) throw new Error('GIS Link Offline')
      const nextData: IGisData = await res.json()

      // If polling detects sync completion after a missed WebSocket event, close overlay smoothly
      if (prevData?.isSyncing && !nextData.isSyncing) {
        setSyncProgress(100)
        setIsCompletingSync(true)
        queryClient.invalidateQueries({ queryKey: ['activity-calendar'] })
        queryClient.invalidateQueries({ queryKey: ['progress-timeline'] })
        queryClient.invalidateQueries({ queryKey: ['certificates-archive'] })

        window.setTimeout(() => {
          setIsCompletingSync(false)
        }, 1300)
      }

      return nextData
    },
    refetchInterval: (query) => (query.state.data?.isSyncing ? 10000 : false),
  })

  const isSyncing = Boolean(gisData?.isSyncing)

  // One-time 4-second sandbox telemetry replay upon entering Demo Mode
  useEffect(() => {
    if (!isDemoReplayActive) return

    sessionStorage.removeItem('al_demo_replay')

    const replayDurationMs = 3200
    const holdAtCompleteMs = 800
    const startedAt = Date.now()
    let closeTimeoutId: number | undefined

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt
      const nextPercent = Math.min(
        100,
        Math.floor((elapsed / replayDurationMs) * 100),
      )
      setSyncProgress(nextPercent)

      if (nextPercent >= 100) {
        window.clearInterval(timer)
        closeTimeoutId = window.setTimeout(() => {
          setIsDemoReplayActive(false)
        }, holdAtCompleteMs)
      }
    }, 35)

    return () => {
      window.clearInterval(timer)
      if (closeTimeoutId) {
        window.clearTimeout(closeTimeoutId)
      }
    }
  }, [isDemoReplayActive])

  // Adaptive role-based progress estimator (ADMIN: ~19 min, USER: ~4 min)
  useEffect(() => {
    if (isDemoReplayActive || !isSyncing) return

    const isLocalHost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1'
    const expectedDurationMs = isLocalHost
      ? 4 * 60 * 1000
      : user?.role === UserRole.ADMIN
        ? 19 * 60 * 1000
        : 4 * 60 * 1000
    const startedAt = Date.now()

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt
      const estimatedPercent = Math.min(
        96,
        Math.floor((elapsed / expectedDurationMs) * 100),
      )
      setSyncProgress((prev) => Math.max(prev, estimatedPercent))
    }, 1000)

    return () => {
      window.clearInterval(timer)
    }
  }, [isSyncing, isDemoReplayActive, user?.role])

  // Subscribe to isolated user WebSocket room using a short-lived signed handshake ticket
  useEffect(() => {
    if (!user) return

    let isDisposed = false
    let socketInstance: ReturnType<typeof io> | null = null

    async function connectTelemetrySocket() {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/ws-token`, {
          credentials: 'include',
        })
        if (!res.ok || isDisposed) return

        const { wsToken } = await res.json()
        if (!wsToken || isDisposed) return

        socketInstance = io(WS_SERVER_URL, {
          auth: { token: wsToken },
          withCredentials: true,
          transports: ['websocket', 'polling'],
        })

        socketInstance.on(
          'telemetry_updated',
          (payload?: { targetUsername?: string }) => {
            setSyncProgress(100)
            setIsCompletingSync(true)

            queryClient.setQueryData(['telemetry-sync-event'], {
              targetUsername: payload?.targetUsername || 'ALL',
              timestamp: Date.now(),
            })

            window.setTimeout(() => {
              queryClient.invalidateQueries({ queryKey: ['geo-stats'] })
              queryClient.invalidateQueries({ queryKey: ['activity-calendar'] })
              queryClient.invalidateQueries({ queryKey: ['progress-timeline'] })
              queryClient.invalidateQueries({
                queryKey: ['certificates-archive'],
              })
              queryClient.invalidateQueries({
                queryKey: ['admin-users-telemetry'],
              })
              setIsCompletingSync(false)
            }, 1300)
          },
        )
      } catch {
        // Silent fallback when WebSocket handshake is unavailable
      }
    }

    connectTelemetrySocket()

    return () => {
      isDisposed = true
      if (socketInstance) {
        socketInstance.disconnect()
      }
    }
  }, [user, queryClient])

  const showSyncOverlay = isSyncing || isCompletingSync || isDemoReplayActive
  const [isOverlayMounted, setIsOverlayMounted] =
    useState<boolean>(showSyncOverlay)

  if (showSyncOverlay && !isOverlayMounted) {
    setIsOverlayMounted(true)
  }

  useEffect(() => {
    if (showSyncOverlay || !isOverlayMounted) return

    const unmountTimer = window.setTimeout(() => {
      setIsOverlayMounted(false)
    }, 700)
    return () => window.clearTimeout(unmountTimer)
  }, [showSyncOverlay, isOverlayMounted])

  return (
    <div className="relative mx-auto h-full min-h-screen overflow-y-auto p-4 md:p-6 lg:h-[calc(100vh-64px)] lg:min-h-0 lg:overflow-hidden">
      {isOverlayMounted && (
        <div
          className={`fixed inset-x-0 top-16 bottom-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm transition-opacity duration-700 ease-out ${
            showSyncOverlay ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <div className="flex w-full max-w-md flex-col items-center rounded-xl border border-emerald-500/30 bg-slate-900/90 p-6 text-center shadow-[0_0_30px_rgba(16,185,129,0.12)]">
            <div className="relative mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10">
              <Radio className="h-6 w-6 animate-pulse text-emerald-400" />
            </div>
            <h3 className="font-mono text-sm font-bold tracking-wider text-emerald-400 uppercase">
              {t.syncingTitle}
            </h3>
            <p className="mt-2 font-mono text-xs leading-relaxed text-slate-300">
              {t.syncingSubtitle}
            </p>
            <div className="mt-4 flex w-full items-center justify-between font-mono text-[11px] font-bold text-emerald-400">
              <span>TELEMETRY UPLINK</span>
              <span>{syncProgress}%</span>
            </div>
            <div className="mt-1.5 w-full overflow-hidden rounded-full bg-slate-800 p-0.5">
              <div
                style={{ width: `${Math.max(4, syncProgress)}%` }}
                className={`h-1.5 rounded-full bg-emerald-500 transition-[width] ease-out ${
                  isCompletingSync ? 'duration-1000' : 'duration-150'
                }`}
              />
            </div>
            <span className="mt-3 font-mono text-[10px] tracking-widest text-slate-500 uppercase">
              {isDemoReplayActive ? t.syncingSandboxHint : t.syncingHint}
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 items-stretch gap-5 pb-2 lg:h-full lg:max-h-full lg:grid-cols-12">
        <div className="flex flex-col space-y-5 lg:col-span-8 lg:h-full lg:overflow-hidden">
          <div className="flex flex-col lg:min-h-0 lg:flex-1">
            <ErrorBoundary>
              <WorldMap />
            </ErrorBoundary>
          </div>
          <div className="shrink-0">
            <ErrorBoundary>
              <ActivityCalendar />
            </ErrorBoundary>
          </div>
        </div>

        <div className="flex flex-col space-y-5 lg:col-span-4 lg:h-full lg:max-h-full lg:overflow-hidden">
          <div className="lg:min-h-0 lg:flex-1">
            <ErrorBoundary>
              <TaskTimeline />
            </ErrorBoundary>
          </div>
          <div className="lg:min-h-0 lg:flex-1">
            <ErrorBoundary>
              <CertificatesGrid />
            </ErrorBoundary>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ProtectedRoute fallback={<AuthForm />}>
          <div className="h-full min-h-screen w-screen overflow-x-hidden bg-[#020617] text-slate-100 antialiased selection:bg-emerald-500/20 selection:text-emerald-400 lg:h-screen lg:overflow-hidden">
            <Header />
            <main>
              <DashboardContent />
            </main>
          </div>
        </ProtectedRoute>
      </AuthProvider>
    </LanguageProvider>
  )
}
