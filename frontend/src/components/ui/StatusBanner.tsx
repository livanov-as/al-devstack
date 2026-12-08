import { ReactNode } from 'react'
import { CheckCircle2, Cpu, Info, Lock, ShieldAlert } from 'lucide-react'

export type BannerVariant =
  | 'sandbox'
  | 'sandbox-cpu'
  | 'error'
  | 'success'
  | 'info'

interface StatusBannerProps {
  variant: BannerVariant
  children: ReactNode
  rightSlot?: ReactNode
  className?: string
}

const VARIANT_CONFIG: Record<
  BannerVariant,
  {
    wrapper: string
    icon: typeof Lock
    iconClass: string
  }
> = {
  sandbox: {
    wrapper:
      'border-amber-500/30 bg-amber-500/10 text-xs font-bold tracking-wide text-amber-400',
    icon: Lock,
    iconClass: 'h-3.5 w-3.5 shrink-0',
  },
  'sandbox-cpu': {
    wrapper:
      'border-amber-500/30 bg-amber-500/10 text-xs font-bold tracking-wide text-amber-400',
    icon: Cpu,
    iconClass: 'h-3.5 w-3.5 shrink-0',
  },
  error: {
    wrapper: 'border-rose-500/30 bg-rose-950/30 text-xs text-rose-400',
    icon: ShieldAlert,
    iconClass: 'mt-0.5 h-4 w-4 shrink-0',
  },
  success: {
    wrapper: 'border-emerald-500/30 bg-emerald-950/30 text-xs text-emerald-400',
    icon: CheckCircle2,
    iconClass: 'h-4 w-4 shrink-0',
  },
  info: {
    wrapper: 'border-emerald-500/20 bg-emerald-500/5 text-xs text-slate-300',
    icon: Info,
    iconClass: 'mt-0.5 h-4 w-4 shrink-0 text-emerald-400',
  },
}

export default function StatusBanner({
  variant,
  children,
  rightSlot,
  className = '',
}: StatusBannerProps) {
  const { wrapper, icon: Icon, iconClass } = VARIANT_CONFIG[variant]

  return (
    <div
      className={`flex shrink-0 flex-col justify-between gap-1.5 rounded-lg border px-3 py-2 sm:flex-row sm:items-center sm:gap-2 ${wrapper} ${className}`}
    >
      <div className="flex items-start gap-2">
        <Icon className={iconClass} />
        <div className="leading-snug">{children}</div>
      </div>
      {rightSlot && (
        <div className="pl-5.5 sm:shrink-0 sm:pl-0">{rightSlot}</div>
      )}
    </div>
  )
}
