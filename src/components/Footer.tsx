/** @jsxImportSource @gambrel/view */
import type { Child } from '@gambrel/view'
import { links } from '../config/site.ts'
import type { Messages } from '../i18n/types.ts'

export function Footer(props: { text: Messages }): Child {
  return (
    <footer class="footer">
      <div class="wrap footer__inner">
        <p>{props.text.footer.built}</p>
        <a href={links.github} rel="noopener" target="_blank" aria-label="GitHub">github.com/thenolle</a>
      </div>
    </footer>
  )
}