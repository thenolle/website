import type { Context } from '@gambrel/core'
import type { Loader, RouteParams } from '@gambrel/router'
import type { Locale } from '../i18n/locales.ts'
import { resolveLocale } from '../server/language.ts'

type PageData = { locale: Locale }

export const loader: Loader<RouteParams, PageData, Context> = (ctx) => ({
  locale: resolveLocale(ctx.context.request, ctx.search)
})