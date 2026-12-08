import { ReactNode } from 'react'
import { X } from 'lucide-react'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { useLanguage } from '../../hooks/useLanguage'

interface ModalWrapperProps {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  icon: ReactNode
  titleBadge?: ReactNode
  maxWidthClass?: 'max-w-md' | 'max-w-2xl' | 'max-w-3xl'
  children: ReactNode
}

export default function ModalWrapper({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  titleBadge,
  maxWidthClass = 'max-w-md',
  children,
}: ModalWrapperProps) {
  const { t } = useLanguage()

  useEscapeKey(isOpen, onClose)

  if (!isOpen) return null

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className={`relative flex max-h-[90vh] w-full ${maxWidthClass} flex-col rounded-xl border border-slate-800 bg-slate-900 p-4 font-mono shadow-2xl sm:p-6`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            {icon}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold tracking-wider text-slate-100 uppercase">
                  {title}
                </h3>
                {titleBadge}
              </div>
              {subtitle && (
                <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            aria-label={t.closeModalAria}
            onClick={onClose}
            className="cursor-pointer rounded-md p-1 text-slate-400 transition-colors hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {children}
      </div>
    </div>
  )
}
