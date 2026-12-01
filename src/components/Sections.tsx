/** @jsxImportSource @gambrel/view */
import type { Child } from '@gambrel/view'
import { AppPanel } from './AppPanel.tsx'
import { links } from '../config/site.ts'
import type { Messages } from '../i18n/types.ts'
import type { ProjectsView } from '../server/github.ts'
import { bars, languageBars } from '../stats/ascii.ts'

export function Section(props: { id: string; index: string; title: string; share: Messages['share']; children?: Child }): Child {
  return (
    <section class="section wrap" id={props.id} aria-labelledby={`${props.id}-title`}>
      <div class="section__head">
        <p class="section__index">{props.index}</p>
        <h2 id={`${props.id}-title`}>{props.title}</h2>
        <button
          type="button"
          class="share"
          data-share={props.id}
          data-copied={props.share.copied}
          aria-label={`${props.share.label}: ${props.title}`}
        >
          #
        </button>
      </div>
      <div class="section__body">{props.children}</div>
    </section>
  )
}

export function About(props: { text: Messages }): Child {
  const { about, share } = props.text
  return (
    <Section id="about" index="01" title={about.title} share={share}>
      {about.paragraphs.map((paragraph) => (
        <p class="lead">{paragraph}</p>
      ))}
    </Section>
  )
}

export function Stack(props: { text: Messages }): Child {
  const { stack, share } = props.text
  return (
    <Section id="stack" index="02" title={stack.title} share={share}>
      <p class="muted">{stack.intro}</p>
      <div class="grid">
        {stack.groups.map((group) => (
          <div class="panel">
            <h3 class="panel__title">{group.name}</h3>
            <ul class="tags">
              {group.items.map((item) => (
                <li>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  )
}

export function Journey(props: { text: Messages }): Child {
  const { journey, share } = props.text
  return (
    <Section id="journey" index="03" title={journey.title} share={share}>
      <p class="muted">{journey.intro}</p>
      <ol class="journey">
        {journey.entries.map((entry) => (
          <li class="journey__item">
            <p class="journey__period">{entry.period}</p>
            <div>
              <h3 class="journey__org">{entry.org}</h3>
              <p class="journey__role">{entry.role}</p>
              <p>{entry.summary}</p>
              <ul class="journey__points">
                {entry.points.map((point) => (
                  <li>{point}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  )
}

export function Method(props: { text: Messages }): Child {
  const { method, share } = props.text
  return (
    <Section id="method" index="04" title={method.title} share={share}>
      <p class="muted">{method.intro}</p>
      <ol class="method">
        {method.items.map((item) => (
          <li class="panel">
            <h3 class="panel__title">{item.title}</h3>
            <p>{item.body}</p>
          </li>
        ))}
      </ol>
    </Section>
  )
}

export function Projects(props: { text: Messages; projects: ProjectsView | null }): Child {
  const { projects: copy, share } = props.text
  const list = props.projects
  const languages = list === null ? [] : [...new Set(list.items.map((item) => item.language).filter((language) => language !== ''))].sort()
  const newest = list === null ? -1 : list.items.reduce((best, item, index) => (item.raw.pushed > (list.items[best]?.raw.pushed ?? 0) ? index : best), 0)
  return (
    <Section id="projects" index="05" title={copy.title} share={share}>
      <p class="muted">{copy.intro}</p>
      {list === null || list.items.length === 0 ? <p class="muted">{copy.empty}</p> : (
        <div data-projects data-showing={copy.showing} data-total={list.items.length}>
          <p class="muted">{copy.summary.replace('{count}', list.total)}</p>
          <p class="muted">{copy.synced} <time datetime={list.synced.iso} data-ago={list.synced.iso}>{list.synced.text}</time></p>
          <div class="toolbar">
            <div class="toolbar__row">
              <label class="sr-only" for="project-search">{copy.search}</label>
              <input id="project-search" type="search" placeholder={copy.searchPlaceholder} autocomplete="off" data-search />
              <label class="sr-only" for="project-sort">{copy.sortLabel}</label>
              <select id="project-sort" data-sort>
                <option value="best">{copy.sortBest}</option>
                <option value="latest">{copy.sortLatest}</option>
                <option value="stars">{copy.sortStars}</option>
                <option value="commits">{copy.sortCommits}</option>
                <option value="name">{copy.sortName}</option>
              </select>
            </div>
            <div class="chips" role="group" aria-label={copy.languageLabel}>
              <button type="button" data-chip="" aria-pressed="true">{copy.allLanguages}</button>
              {languages.map((language) => (
                <button type="button" data-chip={language} aria-pressed="false">{language}</button>
              ))}
            </div>
            <p class="toolbar__count" role="status" data-count></p>
          </div>
          <div class="grid projects" data-list data-wide>
            {list.items.map((item, index) => (
              <article
                class={index === newest ? 'panel project project--latest' : 'panel project'}
                data-rank={String(index)}
                data-name={item.name.toLowerCase()}
                data-text={`${item.name} ${item.description} ${item.language}`.toLowerCase()}
                data-lang={item.language}
                data-stars={String(item.raw.stars)}
                data-commits={String(item.raw.commits)}
                data-pushed={String(item.raw.pushed)}
              >
                {index === newest ? <span class="project__badge">{copy.latestBadge}</span> : null}
                <h3 class="project__name">
                  <a href={item.url} rel="noopener">{item.name}</a>
                </h3>
                {item.description === '' ? null : <p class="project__desc">{item.description}</p>}
                <dl class="project__stats">
                  <div>
                    <dt>{copy.stars}</dt>
                    <dd>{item.stars}</dd>
                  </div>
                  <div>
                    <dt>{copy.forks}</dt>
                    <dd>{item.forks}</dd>
                  </div>
                  <div>
                    <dt>{copy.commits}</dt>
                    <dd>{item.commits}</dd>
                  </div>
                </dl>
                <p class="project__meta">{[item.language, item.lastCommit === '' ? '' : `${copy.lastCommit} ${item.lastCommit} (${item.ago})`].filter((part) => part.trim() !== '').join(' · ')}</p>
              </article>
            ))}
          </div>
          <p class="muted" data-empty hidden>{copy.noResults}</p>
        </div>
      )}
      <p><a class="btn" href={`${links.github}?tab=repositories`} rel="noopener">{copy.cta}</a></p>
      <AppPanel text={props.text} />
    </Section>
  )
}

export function Stats(props: { text: Messages; projects: ProjectsView | null }): Child {
  const { stats: copy, share } = props.text
  const data = props.projects?.stats ?? null
  const total = data === null ? 0 : data.weeks.reduce((sum, value) => sum + value, 0)
  return (
    <Section id="stats" index="06" title={copy.title} share={share}>
      <p class="muted">{copy.intro}</p>
      {data === null ? <p class="muted">{copy.empty}</p> : (
        <div
          class="stats"
          data-stats
          data-weeks={JSON.stringify(data.weeks)}
          data-labels={JSON.stringify(data.labels)}
          data-languages={JSON.stringify(data.languages)}
          data-week={copy.week}
          data-commits-label={copy.commitsCount}
        >
          <dl class="stats__totals">
            {([['commits', copy.commits], ['repos', copy.repos], ['stars', copy.stars], ['forks', copy.forks]] as const).map(([key, label]) => (
              <div class="panel">
                <dt>{label}</dt>
                <dd data-count={String(data.raw[key])}>{data.totals[key]}</dd>
              </div>
            ))}
          </dl>
          <figure class="panel chart">
            <figcaption class="chart__head">
              <h3 class="panel__title">{copy.activity}</h3>
              <div class="chips" role="group" aria-label={copy.range}>
                <button type="button" data-range="12" aria-pressed="false">{copy.range12}</button>
                <button type="button" data-range="26" aria-pressed="false">{copy.range26}</button>
                <button type="button" data-range="52" aria-pressed="true">{copy.range52}</button>
              </div>
            </figcaption>
            <div class="chart__plot">
              <pre class="ascii ascii--chart" data-bars tabindex="0" aria-label={copy.summary.replace('{count}', String(total)).replace('{weeks}', String(data.weeks.length))}>{bars(data.weeks, { rows: 8, progress: 1, cursor: undefined })}</pre>
            </div>
            <p class="chart__readout" role="status" data-readout>{copy.hint}</p>
          </figure>
          <figure class="panel chart">
            <figcaption class="chart__head">
              <h3 class="panel__title">{copy.languages}</h3>
            </figcaption>
            <div class="chart__plot">
              <pre class="ascii ascii--lang" data-langs tabindex="0" aria-label={copy.languages}>{languageBars(data.languages, 1, undefined)}</pre>
            </div>
            <p class="chart__readout">{copy.languagesHint}</p>
          </figure>
        </div>
      )}
    </Section>
  )
}

export function Contact(props: { text: Messages }): Child {
  const { contact, share } = props.text
  const form = contact.form
  return (
    <Section id="contact" index="07" title={contact.title} share={share}>
      <p class="lead">{contact.body}</p>
      <p class="hero__actions">
        {links.discord === '' ? null : <a class="btn btn--solid" href={links.discord} rel="noopener" data-contact="discord">{contact.discord}</a>}
        <a class="btn" href={links.github} rel="noopener">{contact.github}</a>
      </p>
      <form class="form" method="post" action="/api/contact" data-contact-form novalidate>
        <div class="form__row">
          <label for="contact-name">{form.name}</label>
          <input id="contact-name" name="name" type="text" maxlength="60" autocomplete="name" />
        </div>
        <div class="form__row">
          <label for="contact-reply">{form.reply}</label>
          <input id="contact-reply" name="reply" type="text" maxlength="120" autocomplete="off" />
          <small>{form.replyHint}</small>
        </div>
        <div class="form__row">
          <label for="contact-message">{form.message}</label>
          <textarea id="contact-message" name="message" rows="6" minlength="5" maxlength="2000" required></textarea>
        </div>
        <div class="trap" aria-hidden="true"><label>Leave this field empty <input name="website" type="text" tabindex="-1" autocomplete="off" /></label></div>
        <button class="btn btn--solid" type="submit">{form.send}</button>
        <p class="form__status" role="status" data-status data-sending={form.sending} data-sent={form.sent} data-invalid={form.invalid} data-rate={form.rate} data-unavailable={form.unavailable} data-language={form.language} data-personal={form.personal} data-spam={form.spam} data-blocked={form.blocked}></p>
        <p class="form__privacy">{form.privacy}</p>
      </form>
    </Section>
  )
}