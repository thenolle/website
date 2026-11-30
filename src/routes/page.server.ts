import type { Context } from '@gambrel/core'
import type { Loader, RouteParams } from '@gambrel/router'
import type { Locale } from '../i18n/locales.ts'
import { github, toView, type ProjectsView } from '../server/github.ts'
import { resolveLocale } from '../server/language.ts'

type PageData = { locale: Locale; projects: ProjectsView | null }

export const loader: Loader<RouteParams, PageData, Context> = async (context) => {
  const locale = resolveLocale(context.context.request, context.search)
  const snapshot = await github.get()
  return { locale, projects: snapshot === undefined ? null : toView(snapshot, locale) }
}