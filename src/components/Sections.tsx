/** @jsxImportSource @gambrel/view */
import type { Child } from '@gambrel/view'
import { AppPanel } from './AppPanel.tsx'
import { links } from '../config/site.ts'
import type { Messages } from '../i18n/types.ts'
import type { ProjectsView } from '../server/github.ts'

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
  return (
    <Section id="projects" index="05" title={copy.title} share={share}>
      <p class="muted">{copy.intro}</p>
      {list === null || list.items.length === 0 ? <p class="muted">{copy.empty}</p> : (
        <>
          <p class="muted">{copy.summary.replace('{count}', list.total)}</p>
          <div class="grid">
            {list.items.map((item) => (
              <article class="panel project">
                <h3 class="project__name">
                  <a href={item.url} rel="noopener">{item.name}</a>
                </h3>
                <p class="project__desc">{item.description}</p>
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
                <p class="project__meta">{[item.language, `${copy.updated} ${item.updated}`, `${copy.lastCommit} ${item.lastCommit}`].filter((part) => part.trim() !== '').join(' · ')}</p>
              </article>
            ))}
          </div>
        </>
      )}
      <p><a class="btn" href={`${links.github}?tab=repositories`} rel="noopener">{copy.cta}</a></p>
      <AppPanel text={props.text} />
    </Section>
  )
}

export function Contact(props: { text: Messages }): Child {
  const { contact, share } = props.text
  const form = contact.form
  return (
    <Section id="contact" index="06" title={contact.title} share={share}>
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