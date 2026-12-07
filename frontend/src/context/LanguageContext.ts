import { createContext } from 'react'
import { TranslationKeys } from './translations'

// Define explicit interface structure for the multilingual localization context state
export interface LanguageContextType {
  lang: string
  setLang: (lang: string) => void
  t: TranslationKeys
}

// Strictly typed context initialization initialized with a clean null fallback boundary
export const LanguageContext = createContext<LanguageContextType | null>(null)
