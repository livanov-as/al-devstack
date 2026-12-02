---
name: i18n-sync
description: Protocol for adding or updating bilingual (English and Russian) UI copy in the React frontend without breaking TypeScript strictness or Fast Refresh.
---

# Skill: Bilingual Localization Synchronization (`EN` / `RU`)

Follow this checklist whenever adding new user-facing text, labels, tooltips, or error messages in `frontend/`:

## 1. Extend `TranslationKeys` Interface
- Open `frontend/src/context/translations.ts`.
- Add the new property name (camelCase, English identifier) to `export interface TranslationKeys`.

## 2. Populate Both Dictionaries Symmetrically
- Add the English translation inside `en: { ... }` in `frontend/src/context/translations.ts`.
- Add the Russian translation inside `ru: { ... }` in `frontend/src/context/translations.ts`.
- Never leave placeholder English text inside `ru` or hardcode raw strings inside `.tsx` components.

## 3. Consume via `useLanguage` Hook
- In React components, read strings via `const { t } = useLanguage()`.
- For interactive icon-only buttons on mobile viewports (`hidden sm:inline`), always bind `aria-label={t.<key>}` so screen readers and Lighthouse Accessibility stay at 100/100.

## 4. Preserve Fast Refresh Boundaries
- Keep non-component exports (`LanguageContext`, `translations`, `TranslationKeys`) strictly inside `.ts` files (`LanguageContext.ts`, `translations.ts`) and keep `LanguageProvider.tsx` exporting only the default React component.

## 5. Verification
- Run `cd frontend && npm run lint && npm test && npm run build` to verify zero TypeScript missing-key errors and zero ESLint Fast Refresh warnings.
