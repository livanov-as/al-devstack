import {
  Shield,
  Lock,
  RefreshCw,
  Trash2,
  UserCog,
  Database,
  Play,
  Loader2,
} from 'lucide-react'
import { UserRole } from '../context/AuthContext'
import { useAdminModal } from '../hooks/useAdminModal'
import ModalWrapper from './ui/ModalWrapper'
import StatusBanner from './ui/StatusBanner'

interface AdminModalProps {
  isOpen: boolean
  onClose: () => void
}

function getSparklineColor(count: number): string {
  if (count === 0) return 'bg-slate-800 border-slate-700/50'
  if (count <= 2) return 'bg-emerald-900 border-emerald-800'
  if (count <= 5) return 'bg-emerald-700 border-emerald-600'
  if (count <= 7) return 'bg-emerald-500 border-emerald-400'
  return 'bg-emerald-400 border-emerald-300 shadow-[0_0_6px_rgba(52,211,153,0.45)]'
}

export default function AdminModal({ isOpen, onClose }: AdminModalProps) {
  const {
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
  } = useAdminModal(isOpen)

  const finops = adminData?.finops
  const usersList = adminData?.users || []

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
      title={t.adminModalTitle}
      subtitle={t.adminModalSubtitle}
      icon={
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
          <Shield className="h-4 w-4" />
        </div>
      }
      titleBadge={
        isDemo ? (
          <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-amber-400">
            {t.adminReadOnlyBadge}
          </span>
        ) : undefined
      }
    >
      {isDemo && (
        <StatusBanner variant="sandbox" className="mt-4">
          {t.adminSandboxBanner}
        </StatusBanner>
      )}

      {errorMsg && (
        <StatusBanner variant="error" className="mt-3">
          {errorMsg}
        </StatusBanner>
      )}

      {feedbackMsg && (
        <StatusBanner variant="success" className="mt-3">
          {feedbackMsg}
        </StatusBanner>
      )}

      {/* Scrollable Body */}
      <div className="scrollbar-thin mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
        {isLoading && !adminData ? (
          <div className="flex h-40 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-emerald-500" />
          </div>
        ) : (
          <>
            {/* FinOps Metrics Grid */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 p-3">
                <span className="block text-[10px] tracking-wider text-slate-500 uppercase">
                  {t.adminSlotsLabel}
                </span>
                <span className="mt-1 block text-base font-black text-emerald-400">
                  {finops?.activeUserSlots ?? 0} / {finops?.maxUserSlots ?? 10}
                </span>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 p-3">
                <span className="block text-[10px] tracking-wider text-slate-500 uppercase">
                  {t.adminProgressDocsLabel}
                </span>
                <span className="mt-1 block text-base font-black text-slate-200">
                  {finops?.totalProgressDocs ?? 0}
                </span>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 p-3">
                <span className="block text-[10px] tracking-wider text-slate-500 uppercase">
                  {t.adminCertDocsLabel}
                </span>
                <span className="mt-1 block text-base font-black text-slate-200">
                  {finops?.totalCertificateDocs ?? 0}
                </span>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 p-3">
                <span className="block text-[10px] tracking-wider text-slate-500 uppercase">
                  {t.adminClusterStatusLabel}
                </span>
                <span className="mt-1 flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                  <Database className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {finops?.clusterStatus ?? 'CONNECTED'}
                  </span>
                </span>
              </div>
              <div className="col-span-2 rounded-lg border border-slate-800/80 bg-slate-950/50 p-3 sm:col-span-1">
                <span className="block text-[10px] tracking-wider text-slate-500 uppercase">
                  {t.adminRedisStatusLabel}
                </span>
                <span
                  className={`mt-1 flex items-center gap-1.5 text-xs font-bold ${
                    adminData?.redisStatus === 'CONNECTED'
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }`}
                >
                  <Database className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {adminData?.redisStatus ?? 'FALLBACK'}
                  </span>
                </span>
              </div>
            </div>

            {/* Users Registry Header + Flush Cache Button */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-4">
              <h4 className="text-xs font-bold tracking-wider text-slate-300 uppercase">
                {t.adminUsersTableTitle} ({usersList.length})
              </h4>
              <button
                type="button"
                disabled={isDemo || isFlushing}
                title={isDemo ? t.sandboxLockedTooltip : undefined}
                onClick={handleFlushCache}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-bold tracking-wider uppercase transition-all ${
                  isDemo
                    ? 'cursor-not-allowed border-slate-700 bg-slate-800/60 text-slate-500'
                    : 'cursor-pointer border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 active:scale-95'
                }`}
              >
                {isDemo ? (
                  <Lock className="h-3 w-3 text-amber-400" />
                ) : (
                  <RefreshCw
                    className={`h-3 w-3 ${isFlushing ? 'animate-spin' : ''}`}
                  />
                )}
                <span>
                  {isFlushing ? t.adminFlushingCacheBtn : t.adminFlushCacheBtn}
                </span>
              </button>
            </div>

            {/* Users Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-slate-950/40">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-950/80 text-[10px] tracking-wider text-slate-400 uppercase">
                  <tr>
                    <th className="sticky left-0 z-10 border-r border-slate-800/80 bg-slate-950/95 px-2.5 py-2.5 whitespace-nowrap sm:px-3">
                      {t.adminColUser}
                    </th>
                    <th className="px-2.5 py-2.5 whitespace-nowrap sm:px-3">
                      {t.adminColRole}
                    </th>
                    <th className="px-2.5 py-2.5 whitespace-nowrap sm:px-3">
                      {t.adminColTasks}
                    </th>
                    <th className="px-2.5 py-2.5 whitespace-nowrap sm:px-3">
                      {t.adminColActivity7d}
                    </th>
                    <th className="px-2.5 py-2.5 text-right whitespace-nowrap sm:px-3">
                      {t.adminColActions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {usersList.map((row) => {
                    const isSelf = row.username === user?.username
                    const isRowBusy = busyUser === row.username
                    const isRowSyncing = Boolean(syncingUsers[row.username])
                    const isConfirming = confirmDeleteUser === row.username
                    const currentMode = syncModes[row.username] || 'INCREMENTAL'
                    const activityDays =
                      row.dailyActivity7d && row.dailyActivity7d.length === 7
                        ? row.dailyActivity7d
                        : Array.from({ length: 7 }, (_, i) => ({
                            date: `Day ${i + 1}`,
                            count: 0,
                          }))

                    return (
                      <tr
                        key={row.username}
                        className="group transition-colors hover:bg-slate-900/50"
                      >
                        <td className="sticky left-0 z-10 border-r border-slate-800/80 bg-slate-950/95 px-2.5 py-2.5 font-semibold whitespace-nowrap text-slate-200 transition-colors group-hover:bg-slate-900/95 sm:px-3">
                          <div className="flex items-center gap-1.5">
                            <span>{row.username}</span>
                            {isSelf && (
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-400">
                                YOU
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-2.5 py-2.5 whitespace-nowrap sm:px-3">
                          <span
                            className={`rounded border px-2 py-0.5 text-[10px] font-bold ${
                              row.role === UserRole.ADMIN
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                : 'border-slate-700 bg-slate-800 text-slate-300'
                            }`}
                          >
                            {row.role}
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-400 sm:px-3">
                          {row.taskCount}
                        </td>
                        <td className="px-2.5 py-2.5 whitespace-nowrap sm:px-3">
                          <div className="flex items-center gap-1">
                            {activityDays.map((day) => (
                              <span
                                key={day.date}
                                title={`${day.date}: ${day.count} ${day.count === 1 ? t.taskSingular : t.tasks}`}
                                className={`h-2.5 w-2.5 rounded-xs border transition-transform hover:scale-125 ${getSparklineColor(day.count)}`}
                              />
                            ))}
                          </div>
                        </td>
                        <td className="px-2.5 py-2.5 whitespace-nowrap sm:px-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* INC / TOT Parser Mode Toggle */}
                            <div
                              role="group"
                              aria-label="Parser sync mode"
                              className="inline-flex overflow-hidden rounded border border-slate-700/80 bg-slate-950/90 text-[9px] font-bold"
                            >
                              <button
                                type="button"
                                disabled={isRowBusy || isRowSyncing}
                                title={t.adminSyncModeIncTooltip}
                                onClick={() =>
                                  setUserSyncMode(row.username, 'INCREMENTAL')
                                }
                                className={`cursor-pointer px-1.5 py-1 transition-colors ${
                                  currentMode === 'INCREMENTAL'
                                    ? 'bg-sky-500/20 text-sky-300'
                                    : 'text-slate-500 hover:text-slate-300'
                                }`}
                              >
                                INC
                              </button>
                              <button
                                type="button"
                                disabled={isRowBusy || isRowSyncing}
                                title={t.adminSyncModeTotTooltip}
                                onClick={() =>
                                  setUserSyncMode(row.username, 'TOTAL')
                                }
                                className={`cursor-pointer border-l border-slate-800 px-1.5 py-1 transition-colors ${
                                  currentMode === 'TOTAL'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'text-slate-500 hover:text-slate-300'
                                }`}
                              >
                                TOT
                              </button>
                            </div>

                            {/* Force Sync Button */}
                            <button
                              type="button"
                              disabled={isDemo || isRowBusy || isRowSyncing}
                              title={
                                isDemo
                                  ? `${t.adminSyncTooltip} — ${t.sandboxLockedTooltip}`
                                  : `${t.adminSyncTooltip} (${currentMode})`
                              }
                              onClick={() => handleForceSync(row.username)}
                              className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold transition-colors ${
                                isDemo
                                  ? 'cursor-not-allowed border-slate-800 bg-slate-900 text-slate-600'
                                  : isRowSyncing
                                    ? 'cursor-wait border-sky-500/40 bg-sky-500/20 text-sky-300'
                                    : 'cursor-pointer border-sky-500/30 bg-sky-500/10 text-sky-400 hover:bg-sky-500/20'
                              }`}
                            >
                              {isDemo ? (
                                <Lock className="h-3 w-3 text-amber-400/80" />
                              ) : isRowSyncing ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Play className="h-3 w-3" />
                              )}
                              <span className="hidden sm:inline">
                                {isRowSyncing ? 'Syncing...' : 'Sync'}
                              </span>
                            </button>

                            {/* Role Toggle Button */}
                            <button
                              type="button"
                              disabled={isDemo || isRowBusy || isSelf}
                              title={
                                isDemo
                                  ? `${t.adminRoleToggleTooltip} — ${t.sandboxLockedTooltip}`
                                  : t.adminRoleToggleTooltip
                              }
                              onClick={() => handleToggleRole(row)}
                              className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold transition-colors ${
                                isDemo || isSelf
                                  ? 'cursor-not-allowed border-slate-800 bg-slate-900 text-slate-600'
                                  : 'cursor-pointer border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
                              }`}
                            >
                              {isDemo ? (
                                <Lock className="h-3 w-3 text-amber-400/80" />
                              ) : (
                                <UserCog className="h-3 w-3" />
                              )}
                              <span className="hidden sm:inline">Role</span>
                            </button>

                            {/* Cascade Delete Button */}
                            <button
                              type="button"
                              disabled={isDemo || isRowBusy || isSelf}
                              title={
                                isDemo
                                  ? `${t.adminDeleteTooltip} — ${t.sandboxLockedTooltip}`
                                  : isConfirming
                                    ? `${t.adminDeleteConfirm} ${row.username}?`
                                    : t.adminDeleteTooltip
                              }
                              onClick={() => handleDeleteUser(row.username)}
                              className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold transition-colors ${
                                isDemo || isSelf
                                  ? 'cursor-not-allowed border-slate-800 bg-slate-900 text-slate-600'
                                  : isConfirming
                                    ? 'cursor-pointer border-rose-500 bg-rose-500/30 text-rose-200'
                                    : 'cursor-pointer border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                              }`}
                            >
                              {isDemo ? (
                                <Lock className="h-3 w-3 text-amber-400/80" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                              <span className="hidden sm:inline">
                                {isConfirming ? 'OK?' : 'Delete'}
                              </span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </ModalWrapper>
  )
}
