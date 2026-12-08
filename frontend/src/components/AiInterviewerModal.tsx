import { Bot, Sparkles, Send, RotateCcw, CheckCircle2, Cpu } from 'lucide-react'
import {
  DEMO_MAX_LIVE_CALLS,
  useAiInterviewer,
} from '../hooks/useAiInterviewer'
import ModalWrapper from './ui/ModalWrapper'
import LanguageToggle from './ui/LanguageToggle'
import StatusBanner from './ui/StatusBanner'

interface AiInterviewerModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function AiInterviewerModal({
  isOpen,
  onClose,
}: AiInterviewerModalProps) {
  const {
    t,
    isDemo,
    useLiveAi,
    displayedQuestion,
    userAnswer,
    setUserAnswer,
    history,
    isCompleted,
    remainingQuota,
    isLoading,
    errorMsg,
    scrollBottomRef,
    hasStarted,
    avgScore,
    resetSessionState,
    handleStartSession,
    handleSubmitAnswer,
    handleTextareaKeyDown,
  } = useAiInterviewer(isOpen)

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      title={t.aiModalTitle}
      subtitle={t.aiModalSubtitle}
      icon={
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
          <Bot className="h-5 w-5" />
        </div>
      }
      titleBadge={<LanguageToggle variant="compact" />}
    >
      {/* Sandbox Active Preset Banner */}
      {isDemo && hasStarted && !useLiveAi && (
        <StatusBanner
          variant="sandbox-cpu"
          className="mt-3"
          rightSlot={
            <span className="text-[11px] text-amber-300">
              {t.aiLiveQuotaLabel}: {remainingQuota}/{DEMO_MAX_LIVE_CALLS}
            </span>
          }
        >
          {t.aiDemoBanner}
        </StatusBanner>
      )}

      {/* Friendly Daily Live Quota Exhausted Banner */}
      {isDemo && remainingQuota <= 0 && (
        <StatusBanner
          variant="info"
          className="mt-3 border-amber-500/30 bg-amber-500/10"
        >
          <p className="font-bold tracking-wide text-amber-400 uppercase">
            {t.aiQuotaExhaustedTitle}
          </p>
          <p className="mt-1 leading-relaxed text-slate-300">
            {t.aiQuotaExhaustedBody}
          </p>
        </StatusBanner>
      )}

      {/* Error Alert */}
      {errorMsg && (
        <StatusBanner variant="error" className="mt-3">
          {errorMsg}
        </StatusBanner>
      )}

      {/* Body */}
      <div className="scrollbar-thin mt-4 flex-1 space-y-4 overflow-y-auto pr-1">
        {!hasStarted ? (
          isDemo ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Option 1: Unlimited RAM Demo Scenario */}
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleStartSession(false)}
                className="group flex cursor-pointer flex-col justify-between rounded-xl border border-emerald-500/30 bg-slate-950/50 p-4 text-left transition-all hover:border-emerald-400 hover:bg-emerald-500/10 active:scale-[0.99] disabled:opacity-50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                      <Cpu className="h-4 w-4" />
                    </span>
                    <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400 uppercase">
                      RAM · FREE
                    </span>
                  </div>
                  <h4 className="mt-3 text-sm font-bold text-slate-100 group-hover:text-emerald-300">
                    {t.aiPresetCardTitle}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {t.aiPresetCardDesc}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-emerald-400 uppercase">
                  <Bot className="h-3.5 w-3.5" />
                  <span>{t.aiStartBtn}</span>
                </div>
              </button>

              {/* Option 2: Real OpenRouter LLM Session */}
              <button
                type="button"
                disabled={isLoading || remainingQuota <= 0}
                onClick={() => handleStartSession(true)}
                className="group flex cursor-pointer flex-col justify-between rounded-xl border border-sky-500/30 bg-slate-950/50 p-4 text-left transition-all hover:border-sky-400 hover:bg-sky-500/10 active:scale-[0.99] disabled:cursor-not-allowed disabled:border-slate-800 disabled:opacity-45"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <span className="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-300 uppercase">
                      {remainingQuota}/{DEMO_MAX_LIVE_CALLS}
                    </span>
                  </div>
                  <h4 className="mt-3 text-sm font-bold text-slate-100 group-hover:text-sky-300">
                    {t.aiLiveCardTitle}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {t.aiLiveCardDesc}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-sky-400 uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {t.aiTryLiveBtn} ({remainingQuota}/{DEMO_MAX_LIVE_CALLS})
                  </span>
                </div>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800/80 bg-slate-950/40 p-6 text-center">
              <Sparkles className="h-8 w-8 text-emerald-400" />
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
                {t.aiModalSubtitle}
              </p>
              <div className="mt-5">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleStartSession(false)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-5 py-2.5 text-xs font-bold tracking-wider text-emerald-400 uppercase transition-all hover:bg-emerald-500/25 active:scale-95 disabled:opacity-50"
                >
                  <Bot className="h-4 w-4" />
                  <span>{t.aiStartBtn}</span>
                </button>
              </div>
            </div>
          )
        ) : (
          <>
            {/* Completed Turns History */}
            {history.map((turn, idx) => {
              const resolvedTurnQuestion =
                turn.mode === 'DEMO_PRESET' && turn.presetTurn
                  ? turn.presetTurn === 1
                    ? t.aiDemoQ1
                    : t.aiDemoQ2
                  : turn.question

              const resolvedTurnFeedback =
                turn.mode === 'DEMO_PRESET' && turn.presetTurn
                  ? turn.presetTurn === 1
                    ? t.aiDemoF1
                    : t.aiDemoF2
                  : turn.feedback

              return (
                <div
                  key={idx}
                  className="space-y-3 rounded-xl border border-slate-800/80 bg-slate-950/40 p-4"
                >
                  <div className="text-sm leading-relaxed text-slate-200">
                    <span className="font-bold text-emerald-400">
                      Q{idx + 1}:{' '}
                    </span>
                    {resolvedTurnQuestion}
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 text-sm whitespace-pre-wrap text-slate-200">
                    <span className="font-bold text-sky-400">
                      {t.aiUserLabel}:{' '}
                    </span>
                    {turn.answer}
                  </div>
                  <div className="space-y-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm">
                    <div className="flex items-start justify-between gap-3">
                      <p className="leading-relaxed text-slate-300">
                        {resolvedTurnFeedback}
                      </p>
                      <span className="shrink-0 rounded border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                        {t.aiScoreLabel}: {turn.score}/10
                      </span>
                    </div>
                    {turn.isShortDemoAnswer && (
                      <p className="border-t border-amber-500/20 pt-2 text-xs text-amber-400">
                        {t.aiDemoShortHint}
                      </p>
                    )}
                  </div>
                </div>
              )
            })}

            {/* Active Streamed Question */}
            {!isCompleted && displayedQuestion && (
              <div className="rounded-xl border border-emerald-500/30 bg-slate-950/60 p-4">
                <span className="mb-2 inline-block rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold tracking-widest text-emerald-400 uppercase">
                  {t.aiNextQuestionBadge} · {history.length + 1} /{' '}
                  {isDemo ? 2 : 3}
                </span>
                <p className="text-sm leading-relaxed text-slate-100">
                  {displayedQuestion}
                </p>
              </div>
            )}

            {/* Completion Summary */}
            {isCompleted && (
              <div className="flex flex-col items-center rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-5 text-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                <h4 className="mt-2 text-sm font-bold tracking-wider text-emerald-400 uppercase">
                  {t.aiCompletedTitle}
                </h4>
                {avgScore && (
                  <p className="mt-1 text-sm text-slate-300">
                    {t.aiScoreLabel}:{' '}
                    <span className="font-bold text-emerald-400">
                      {avgScore} / 10
                    </span>
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => resetSessionState()}
                  className="mt-4 flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-emerald-500/40 hover:text-emerald-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.aiRestartBtn}</span>
                </button>
              </div>
            )}

            <div ref={scrollBottomRef} />
          </>
        )}
      </div>

      {/* Answer Input Form */}
      {hasStarted && !isCompleted && (
        <form
          onSubmit={handleSubmitAnswer}
          className="mt-4 flex shrink-0 flex-col gap-2 border-t border-slate-800 pt-3"
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <textarea
              rows={3}
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              disabled={isLoading}
              placeholder={t.aiAnswerPlaceholder}
              className="w-full flex-1 resize-none rounded-lg border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-emerald-500/50"
            />
            <button
              type="submit"
              disabled={isLoading || !userAnswer.trim()}
              className="flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-5 py-2.5 text-xs font-bold tracking-wider text-emerald-400 uppercase transition-all hover:bg-emerald-500/25 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isLoading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-emerald-400" />
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>{t.aiSubmitAnswerBtn}</span>
                </>
              )}
            </button>
          </div>
          <span className="text-xs text-slate-500">{t.aiInputHint}</span>
        </form>
      )}
    </ModalWrapper>
  )
}
