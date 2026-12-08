import { RotateCcw, Lock } from 'lucide-react'
import { TranslationKeys } from '../context/translations'
import { useResetProgress } from '../hooks/useResetProgress'
import ModalWrapper from './ui/ModalWrapper'
import StatusBanner from './ui/StatusBanner'

interface ResetProgressModalProps {
  isOpen: boolean
  onClose: () => void
}

interface SectorOption {
  id: string
  labelKey?: keyof TranslationKeys
  name?: string
}

const SECTOR_OPTIONS: SectorOption[] = [
  { id: 'all', labelKey: 'resetSectorAll' },
  { id: 'europe', name: 'Europe' },
  { id: 'asia', name: 'Asia' },
  { id: 'africa', name: 'Africa' },
  { id: 'north_america', name: 'North America' },
  { id: 'south_america', name: 'South America' },
  { id: 'australia_oceania', name: 'Australia & Oceania' },
]

export default function ResetProgressModal({
  isOpen,
  onClose,
}: ResetProgressModalProps) {
  const {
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
  } = useResetProgress(isOpen, onClose)

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title={t.resetModalTitle}
      subtitle={t.resetModalSubtitle}
      icon={
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-400">
          <RotateCcw className="h-4 w-4" />
        </div>
      }
    >
      {/* Sandbox Read-Only Banner */}
      {isDemo && (
        <StatusBanner variant="sandbox" className="mt-4">
          {t.resetSandboxBanner}
        </StatusBanner>
      )}

      {/* Error / Success Alerts */}
      {errorMsg && (
        <StatusBanner variant="error" className="mt-4">
          {errorMsg}
        </StatusBanner>
      )}

      {feedbackMsg && (
        <StatusBanner variant="success" className="mt-4">
          {feedbackMsg}
        </StatusBanner>
      )}

      {/* Controls */}
      <div className="mt-5 space-y-4">
        {/* Sector Selector */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold tracking-wider text-slate-400 uppercase">
            {t.resetSectorLabel}
          </label>
          <select
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            disabled={isResetting}
            className="w-full cursor-pointer rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2.5 text-xs text-slate-200 transition-colors outline-none focus:border-emerald-500/50"
          >
            {SECTOR_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.labelKey ? t[opt.labelKey] : opt.name}
              </option>
            ))}
          </select>
        </div>

        {/* Strict Lesson Mode Toggle */}
        <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-800/80 bg-slate-950/40 p-3.5">
          <div className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              {t.resetStrictLabel}
            </span>
            <span className="text-xs leading-relaxed text-slate-400">
              {t.resetStrictHint}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={strictMode}
            disabled={isTogglingStrict}
            onClick={handleToggleStrictMode}
            className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
              strictMode
                ? 'border-emerald-400 bg-emerald-500'
                : 'border-slate-700 bg-slate-800'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-slate-950 transition-transform ${
                strictMode ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Certificates Preservation Notice */}
        <StatusBanner variant="info">{t.resetCertNotice}</StatusBanner>
      </div>

      {/* Action Footer */}
      <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-slate-800 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-slate-800"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={isDemo || isResetting}
          title={isDemo ? t.sandboxLockedTooltip : undefined}
          onClick={handleConfirmReset}
          className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold tracking-wider uppercase transition-all ${
            isDemo
              ? 'cursor-not-allowed border-slate-700 bg-slate-800/60 text-slate-500'
              : 'cursor-pointer border-rose-500/40 bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 active:scale-[0.98]'
          }`}
        >
          {isDemo && <Lock className="h-3.5 w-3.5 text-amber-400" />}
          <span>{isResetting ? t.resetConfirmingBtn : t.resetConfirmBtn}</span>
        </button>
      </div>
    </ModalWrapper>
  )
}
