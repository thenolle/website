/** @jsxImportSource @gambrel/view */
import type { Child } from '@gambrel/view'
import { locales, type Locale } from '../i18n/locales.ts'
import type { Messages } from '../i18n/types.ts'

export function Nav(props: { text: Messages; locale: Locale }): Child {
  const { text, locale } = props

  return (
    <header class="nav">
      <div class="wrap nav__inner">
        <a class="nav__brand" href="#top" aria-label="Nolly">nolly<span aria-hidden="true">_</span></a>
        <button type="button" class="nav__toggle" aria-expanded="false" aria-controls="menu">{text.a11y.menu}</button>
        <nav id="menu" class="nav__links" aria-label={text.a11y.sections}>
          <a href="#about">{text.nav.about}</a>
          <a href="#stack">{text.nav.stack}</a>
          <a href="#journey">{text.nav.journey}</a>
          <a href="#method">{text.nav.method}</a>
          <a href="#projects">{text.nav.projects}</a>
          <a href="#stats">{text.nav.stats}</a>
          <a href="#contact">{text.nav.contact}</a>
        </nav>
        <form class="nav__lang" method="post" action="/api/language" data-language aria-label={text.a11y.language}>
          {locales.map((code) => <button type="submit" name="lang" value={code} lang={code} aria-current={code === locale ? 'true' : null}>{code.toUpperCase()}</button>)}
        </form>
      </div>
    </header>
  )
}