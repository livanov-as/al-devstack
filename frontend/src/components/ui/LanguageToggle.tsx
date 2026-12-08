import { useLanguage } from '../../hooks/useLanguage'

interface LanguageToggleProps {
  variant?: 'default' | 'compact' | 'floating'
}

export default function LanguageToggle({
  variant = 'default',
}: LanguageToggleProps) {
  const { t, lang, setLang } = useLanguage()

  const variantClasses: Record<
    NonNullable<LanguageToggleProps['variant']>,
    string
  > = {
    default:
      'rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 font-mono text-xs font-semibold text-slate-300 transition-all duration-200 hover:border-emerald-500/50 hover:text-emerald-400 active:scale-95',
    compact:
      'rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold tracking-widest text-emerald-400 uppercase transition-all hover:border-emerald-400 hover:bg-emerald-500/20 active:scale-95',
    floating:
      'absolute top-4 right-4 rounded border border-slate-800 bg-slate-950/40 px-2 py-1 text-[10px] font-bold text-slate-300 transition-all hover:border-emerald-500/40 hover:text-emerald-400',
  }

  return (
    <button
      type="button"
      aria-label={t.switchLangAria}
      onClick={() => setLang(lang === 'en' ? 'ru' : 'en')}
      className={`cursor-pointer ${variantClasses[variant]}`}
    >
      {lang.toUpperCase()}
    </button>
  )
}
