import type { Locale } from '../i18n/locales.ts'
import type { Section } from '../seo/sections.ts'

export interface CardText {
  readonly title: string
  readonly lines: readonly string[]
}

export const cardText: Readonly<Record<Locale, Readonly<Record<Section, CardText>>>> = {
  en: {
    about: { title: 'ABOUT', lines: ['WHO I AM AND', 'WHAT I BUILD'] },
    stack: { title: 'STACK', lines: ['THE TOOLS I', 'BUILD WITH'] },
    journey: { title: 'JOURNEY', lines: ['WHERE I HAVE WORKED', 'AND WHAT I LEARNED'] },
    method: { title: 'METHOD', lines: ['HOW AN IDEA BECOMES', 'SOMETHING SHIPPED'] },
    projects: { title: 'PROJECTS', lines: ['LATEST AND TOP REPOS', 'LIVE FROM GITHUB'] },
    stats: { title: 'STATS', lines: ['COMMITS AND LANGUAGES', 'DRAWN IN ASCII'] },
    contact: { title: 'CONTACT', lines: ['LET US BUILD', 'SOMETHING TOGETHER'] }
  },
  fr: {
    about: { title: 'A PROPOS', lines: ['QUI JE SUIS ET', 'CE QUE JE CONSTRUIS'] },
    stack: { title: 'STACK', lines: ['LES OUTILS AVEC', 'LESQUELS JE CONSTRUIS'] },
    journey: { title: 'PARCOURS', lines: ['MES EXPERIENCES', 'ET MES APPRENTISSAGES'] },
    method: { title: 'METHODE', lines: ['COMMENT UNE IDEE', 'DEVIENT UN PRODUIT'] },
    projects: { title: 'PROJETS', lines: ['DERNIERS ET MEILLEURS', 'DEPOTS, EN DIRECT'] },
    stats: { title: 'STATS', lines: ['COMMITS ET LANGAGES', 'DESSINES EN ASCII'] },
    contact: { title: 'CONTACT', lines: ['CONSTRUISONS QUELQUE', 'CHOSE ENSEMBLE'] }
  }
}