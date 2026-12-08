import { useState, useEffect, useRef } from 'react'
import { UserRole } from '../context/AuthContext'
import { useAuth } from './useAuth'
import { useLanguage } from './useLanguage'
import { API_BASE_URL } from '../config'

export const DEMO_MAX_LIVE_CALLS = 2
const DEMO_QUOTA_STORAGE_KEY = 'al_ai_demo_quota'

export interface CompletedTurn {
  mode: 'DEMO_PRESET' | 'LIVE_AI'
  presetTurn?: number
  question: string
  answer: string
  score: number
  feedback: string
  isShortDemoAnswer?: boolean
}

interface InterviewApiResponse {
  mode: 'DEMO_PRESET' | 'LIVE_AI'
  presetTurn?: number
  question?: string
  feedback?: string
  score?: number
  isCompleted: boolean
  remainingLiveQuota?: number
}

function getTodayDateKey(): string {
  return new Date().toISOString().split('T')[0]
}

function readLocalDemoRemaining(): number {
  try {
    const raw = localStorage.getItem(DEMO_QUOTA_STORAGE_KEY)
    if (!raw) return DEMO_MAX_LIVE_CALLS
    const parsed = JSON.parse(raw) as { dateKey?: string; used?: number }
    if (parsed.dateKey !== getTodayDateKey()) {
      localStorage.removeItem(DEMO_QUOTA_STORAGE_KEY)
      return DEMO_MAX_LIVE_CALLS
    }
    const used = Number(parsed.used) || 0
    return Math.max(0, DEMO_MAX_LIVE_CALLS - used)
  } catch {
    return DEMO_MAX_LIVE_CALLS
  }
}

function writeLocalDemoRemaining(remaining: number): void {
  try {
    const safeRemaining = Math.max(
      0,
      Math.min(DEMO_MAX_LIVE_CALLS, Math.floor(remaining)),
    )
    const used = DEMO_MAX_LIVE_CALLS - safeRemaining
    localStorage.setItem(
      DEMO_QUOTA_STORAGE_KEY,
      JSON.stringify({ dateKey: getTodayDateKey(), used }),
    )
  } catch {
    // Ignore storage quota errors in restricted browser contexts
  }
}

export function useAiInterviewer(isOpen: boolean) {
  const { user } = useAuth()
  const { t, lang } = useLanguage()

  const isDemo = user?.role === UserRole.DEMO_USER

  const [useLiveAi, setUseLiveAi] = useState<boolean>(false)
  const [activeMode, setActiveMode] = useState<'DEMO_PRESET' | 'LIVE_AI'>(
    'DEMO_PRESET',
  )
  const [activePresetTurn, setActivePresetTurn] = useState<number | undefined>(
    undefined,
  )
  const [liveQuestionText, setLiveQuestionText] = useState<string>('')
  const [displayedQuestion, setDisplayedQuestion] = useState<string>('')
  const [userAnswer, setUserAnswer] = useState<string>('')
  const [history, setHistory] = useState<CompletedTurn[]>([])
  const [isCompleted, setIsCompleted] = useState<boolean>(false)
  const [remainingQuota, setRemainingQuota] = useState<number>(() =>
    readLocalDemoRemaining(),
  )
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const scrollBottomRef = useRef<HTMLDivElement>(null)

  // Resolve active question dynamically so DEMO_PRESET translates immediately on EN/RU toggle
  const resolvedActiveQuestion =
    activeMode === 'DEMO_PRESET' && activePresetTurn
      ? activePresetTurn === 1
        ? t.aiDemoQ1
        : t.aiDemoQ2
      : liveQuestionText

  // Smooth typewriter streaming effect for AI questions
  useEffect(() => {
    if (!resolvedActiveQuestion) {
      setDisplayedQuestion('')
      return
    }

    setDisplayedQuestion('')
    let index = 0
    const timer = window.setInterval(() => {
      index += 3
      setDisplayedQuestion(resolvedActiveQuestion.slice(0, index))
      if (index >= resolvedActiveQuestion.length) {
        window.clearInterval(timer)
      }
    }, 16)

    return () => window.clearInterval(timer)
  }, [resolvedActiveQuestion])

  useEffect(() => {
    scrollBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history, displayedQuestion, isCompleted])

  const resetSessionState = () => {
    setActivePresetTurn(undefined)
    setLiveQuestionText('')
    setDisplayedQuestion('')
    setUserAnswer('')
    setHistory([])
    setIsCompleted(false)
    setErrorMsg(null)
  }

  useEffect(() => {
    if (!isOpen) return

    resetSessionState()
    setUseLiveAi(false)

    if (!isDemo) return

    const localLeft = readLocalDemoRemaining()
    setRemainingQuota(localLeft)

    let cancelled = false
    fetch(`${API_BASE_URL}/ai/interview/quota`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || typeof data.remainingLiveQuota !== 'number') {
          return
        }
        const synced = Math.min(localLeft, data.remainingLiveQuota)
        setRemainingQuota(synced)
        writeLocalDemoRemaining(synced)
      })
      .catch(() => {
        // Keep localStorage fallback quota if network check fails
      })

    return () => {
      cancelled = true
    }
  }, [isOpen, isDemo])

  const syncQuotaFromResponse = (
    serverRemaining?: number,
    consumed = false,
  ) => {
    if (!isDemo) return
    if (typeof serverRemaining === 'number') {
      const next = Math.min(readLocalDemoRemaining(), serverRemaining)
      setRemainingQuota(next)
      writeLocalDemoRemaining(next)
    } else if (consumed) {
      const next = Math.max(0, readLocalDemoRemaining() - 1)
      setRemainingQuota(next)
      writeLocalDemoRemaining(next)
    }
  }

  const handleStartSession = async (liveMode: boolean) => {
    if (isLoading) return
    if (isDemo && liveMode && remainingQuota <= 0) return

    setIsLoading(true)
    setErrorMsg(null)
    resetSessionState()
    setUseLiveAi(liveMode)

    try {
      const res = await fetch(`${API_BASE_URL}/ai/interview/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          lang,
          useLiveAi: liveMode,
        }),
      })

      if (!res.ok) {
        if (res.status === 429 && isDemo && liveMode) {
          setRemainingQuota(0)
          writeLocalDemoRemaining(0)
          return
        }
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.message || 'Failed to start AI interview')
      }

      const data: InterviewApiResponse = await res.json()
      syncQuotaFromResponse(data.remainingLiveQuota, liveMode)

      setActiveMode(data.mode)
      setActivePresetTurn(data.presetTurn)
      setLiveQuestionText(data.question || '')
      setIsCompleted(Boolean(data.isCompleted))
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'AI Interviewer service unavailable.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  const submitCurrentAnswer = async () => {
    if (!resolvedActiveQuestion || !userAnswer.trim() || isLoading) return

    const currentQuestion = resolvedActiveQuestion
    const currentAnswer = userAnswer.trim()
    const currentTurnNumber = history.length + 1
    const isShortDemo =
      activeMode === 'DEMO_PRESET' && currentAnswer.length < 15

    setIsLoading(true)
    setErrorMsg(null)

    try {
      const res = await fetch(`${API_BASE_URL}/ai/interview/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          lang,
          question: currentQuestion,
          answer: currentAnswer,
          history: history.map((h) => ({
            question: h.question,
            answer: h.answer,
            score: h.score,
          })),
          useLiveAi,
        }),
      })

      if (!res.ok) {
        if (res.status === 429 && isDemo && useLiveAi) {
          setRemainingQuota(0)
          writeLocalDemoRemaining(0)
          return
        }
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.message || 'Failed to evaluate answer')
      }

      const data: InterviewApiResponse = await res.json()
      syncQuotaFromResponse(data.remainingLiveQuota, useLiveAi)

      setHistory((prev) => [
        ...prev,
        {
          mode: data.mode,
          presetTurn: data.presetTurn ?? currentTurnNumber,
          question: currentQuestion,
          answer: currentAnswer,
          score: data.score ?? 7,
          feedback: data.feedback || '',
          isShortDemoAnswer: isShortDemo,
        },
      ])

      setUserAnswer('')
      setActiveMode(data.mode)
      setActivePresetTurn(
        data.mode === 'DEMO_PRESET' && !data.isCompleted
          ? currentTurnNumber + 1
          : undefined,
      )
      setLiveQuestionText(data.question || '')
      setIsCompleted(Boolean(data.isCompleted))
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to submit interview response.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmitAnswer = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    await submitCurrentAnswer()
  }

  const handleTextareaKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void submitCurrentAnswer()
    }
  }

  const hasStarted =
    Boolean(resolvedActiveQuestion) || history.length > 0 || isCompleted
  const avgScore =
    history.length > 0
      ? (
          history.reduce((sum, item) => sum + item.score, 0) / history.length
        ).toFixed(1)
      : null

  return {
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
  }
}
