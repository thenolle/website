import type { Locale } from './locales.ts'
import { en } from './en.ts'
import { fr } from './fr.ts'
import type { Messages } from './types.ts'

export const messages: Readonly<Record<Locale, Messages>> = { en, fr }