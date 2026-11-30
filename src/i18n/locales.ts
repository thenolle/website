export const locales = ['en', 'fr'] as const

export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'en'

export interface LocaleInfo {
  readonly native: string
  readonly ogLocale: string
  readonly dir: 'ltr' | 'rtl'
}

export const localeInfo: Readonly<Record<Locale, LocaleInfo>> = {
  en: { native: 'English', ogLocale: 'en_US', dir: 'ltr' },
  fr: { native: 'Français', ogLocale: 'fr_FR', dir: 'ltr' }
}

export function isLocale(value: string | null | undefined): value is Locale {
  return value !== null && value !== undefined && (locales as readonly string[]).includes(value)
}