/** @jsxImportSource @gambrel/view */
import { onCleanup } from '@gambrel/reactivity'
import type { Child } from '@gambrel/view'
import { channelIds } from '../ascii/channels.ts'
import { startTv } from '../ascii/tv.ts'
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

function mountArt(element: unknown, text: Messages): void {
  const host = element as HTMLElement
  let stop: (() => void) | undefined
  const frame = requestAnimationFrame(() => {
    stop = startTv(host, {
      label: text.hero.artLabel,
      channelWord: text.hero.channelWord,
      channels: channelIds.map((id) => text.channels[id]),
      saved: text.hero.saved
    })
  })
  onCleanup(() => {
    cancelAnimationFrame(frame)
    stop?.()
  })
}

export function Hero(props: { text: Messages }): Child {
  const { text } = props
  const { hero } = text

  return (
    <section class="hero wrap" id="top" aria-labelledby="hero-title">
      <div class="hero__copy">
        <p class="hero__eyebrow">{hero.eyebrow}</p>
        <h1 id="hero-title"><span class="sr-only">Nolly. </span>{hero.before}{' '}<em>{hero.accent}</em>{hero.after}</h1>
        <p class="hero__actions">
          <a class="btn btn--solid" href="#projects">{hero.primary}</a>
          <a class="btn" href="#contact">{hero.secondary}</a>
        </p>
      </div>
      <div class="hero__stage">
        <div class="hero__art" ref={(element: HTMLElement) => mountArt(element, text)}><pre class="ascii" data-ascii="crt" role="img" aria-label={hero.artLabel}>{art}</pre></div>
        <p class="hero__channel" data-tv="channel" aria-live="polite"></p>
        <div class="hero__controls" data-tv="controls" role="group" aria-label={hero.controls} hidden>
          <button type="button" data-tv="prev" aria-label={hero.prev}>{'<'}</button>
          <button type="button" data-tv="next" aria-label={hero.next}>{'>'}</button>
          <button type="button" data-tv="reset">{hero.reset}</button>
          <button type="button" data-tv="free" aria-pressed="false">{hero.free}</button>
          <button type="button" data-tv="snap" aria-label={hero.snapLabel}>{hero.snap}</button>
        </div>
        <p class="hero__hint" aria-hidden="true">{hero.hint}</p>
      </div>
    </section>
  )
}