/** @jsxImportSource @gambrel/view */
import type { LoaderData, PageProps, RouteParams } from '@gambrel/router'
import type { Child } from '@gambrel/view'
import { Hero } from '../components/Hero.tsx'
import { About, Contact, Journey, Method, Projects, Stack, Stats } from '../components/Sections.tsx'
import { messages } from '../i18n/messages.ts'
import type { loader } from './page.server.ts'

export default function HomePage(props: PageProps<RouteParams, LoaderData<typeof loader>>): Child {
  const text = messages[props.data.locale]

  return (
    <>
      <Hero text={text} />
      <About text={text} />
      <Stack text={text} />
      <Journey text={text} />
      <Method text={text} />
      <Projects text={text} projects={props.data.projects} />
      <Stats text={text} projects={props.data.projects} />
      <Contact text={text} />
    </>
  )
}