/** @jsxImportSource @gambrel/view */
import type { Child } from '@gambrel/view'
import { links } from '../config/site.ts'
import type { Messages } from '../i18n/types.ts'

function Section(props: { id: string; index: string; title: string; children?: Child }): Child {
  return (
    <section class="section wrap" id={props.id} aria-labelledby={`${props.id}-title`}>
      <div class="section__head">
        <p class="section__index">{props.index}</p>
        <h2 id={`${props.id}-title`}>{props.title}</h2>
      </div>
      <div class="section__body">{props.children}</div>
    </section>
  )
}

export function About(props: { text: Messages }): Child {
  const { about } = props.text
  return (
    <Section id="about" index="01" title={about.title}>
      {about.paragraphs.map((paragraph) => (
        <p class="lead">{paragraph}</p>
      ))}
    </Section>
  )
}

export function Stack(props: { text: Messages }): Child {
  const { stack } = props.text
  return (
    <Section id="stack" index="02" title={stack.title}>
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
  const { journey } = props.text
  return (
    <Section id="journey" index="03" title={journey.title}>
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
  const { method } = props.text
  return (
    <Section id="method" index="04" title={method.title}>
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

export function Projects(props: { text: Messages }): Child {
  const { projects } = props.text
  return (
    <Section id="projects" index="05" title={projects.title}>
      <p class="muted">{projects.intro}</p>
      <p>
        <a class="btn" href={`${links.github}?tab=repositories`} rel="noopener">
          {projects.cta}
        </a>
      </p>
    </Section>
  )
}

export function Contact(props: { text: Messages }): Child {
  const { contact } = props.text
  return (
    <Section id="contact" index="06" title={contact.title}>
      <p class="lead">{contact.body}</p>
      <p class="hero__actions">
        {links.discord === '' ? null : (
          <a class="btn btn--solid" href={links.discord} rel="noopener" data-contact="discord">
            {contact.discord}
          </a>
        )}
        <a class="btn" href={links.github} rel="noopener">
          {contact.github}
        </a>
      </p>
    </Section>
  )
}