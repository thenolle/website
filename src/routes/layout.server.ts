import type { Context } from '@gambrel/core'
import type { Loader, RouteParams } from '@gambrel/router'
import type { Locale } from '../i18n/locales.ts'
import { buildHead, type HeadData } from '../seo/head.ts'
import { sectionFrom } from '../seo/sections.ts'
import { loadEnv } from '../server/env.ts'
import { resolveLocale } from '../server/language.ts'

const { siteUrl } = loadEnv()

type LayoutData = { locale: Locale; head: HeadData }

export const loader: Loader<RouteParams, LayoutData, Context> = (context) => {
  const locale = resolveLocale(context.context.request, context.search)
  const section = sectionFrom(new URLSearchParams(context.search).get('s'))
  return { locale, head: buildHead(siteUrl, context.pathname, locale, section) }
}