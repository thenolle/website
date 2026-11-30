/** @jsxImportSource @gambrel/view */
import type { Child } from '@gambrel/view'
import type { Messages } from '../i18n/types.ts'

const art = [
  '     .-------------------.',
  '    /                   /|',
  '   .-------------------. |',
  '   | .---------------. | |',
  '   | |:::|||:::|||:::| | |',
  '   | |:::|||:::|||:::| | |',
  '   | |:::|||:::|||:::| | |',
  '   | |:::|||:::|||:::| | |',
  "   | '---------------' | '",
  '   |   o  ----------   |/',
  "   '-------------------'"
].join('\n')

export function Hero(props: { text: Messages }): Child {
  const { hero } = props.text

  return (
    <section class="hero wrap" id="top" aria-labelledby="hero-title">
      <div class="hero__copy">
        <p class="hero__eyebrow">{hero.eyebrow}</p>
        <h1 id="hero-title">
          <span class="sr-only">Nolly. </span>
          {hero.before}
          {' '}
          <em>{hero.accent}</em>
          {hero.after}
        </h1>
        <p class="hero__actions">
          <a class="btn btn--solid" href="#projects">
            {hero.primary}
          </a>
          <a class="btn" href="#contact">
            {hero.secondary}
          </a>
        </p>
      </div>
      <div class="hero__art" aria-hidden="true">
        <pre class="ascii" data-ascii="crt">
          {art}
        </pre>
      </div>
    </section>
  )
}