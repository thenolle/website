import type { ChannelId } from '../ascii/channels.ts'

export interface Entry {
  readonly period: string
  readonly org: string
  readonly role: string
  readonly summary: string
  readonly points: readonly string[]
}

export interface Messages {
  readonly meta: {
    readonly title: string
    readonly description: string
    readonly imageAlt: string
    readonly cardLines: readonly string[]
  }
  readonly a11y: {
    readonly skipToContent: string
    readonly language: string
    readonly sections: string
    readonly menu: string
  }
  readonly nav: {
    readonly about: string
    readonly stack: string
    readonly journey: string
    readonly method: string
    readonly projects: string
    readonly stats: string
    readonly contact: string
  }
  readonly hero: {
    readonly eyebrow: string
    readonly before: string
    readonly accent: string
    readonly after: string
    readonly primary: string
    readonly secondary: string
    readonly artLabel: string
    readonly hint: string
    readonly channelWord: string
    readonly controls: string
    readonly prev: string
    readonly next: string
    readonly reset: string
    readonly free: string
    readonly snap: string
    readonly snapLabel: string
    readonly saved: string
  }
  readonly channels: Readonly<Record<ChannelId, string>>
  readonly share: { readonly label: string; readonly copied: string }
  readonly app: {
    readonly title: string
    readonly intro: string
    readonly enable: string
    readonly disable: string
    readonly install: string
    readonly installed: string
    readonly status: {
      readonly unsupported: string
      readonly install: string
      readonly blocked: string
      readonly off: string
      readonly on: string
      readonly working: string
      readonly error: string
    }
  }
  readonly projects: {
    readonly title: string
    readonly intro: string
    readonly cta: string
    readonly summary: string
    readonly empty: string
    readonly stars: string
    readonly forks: string
    readonly commits: string
    readonly updated: string
    readonly lastCommit: string
    readonly search: string
    readonly searchPlaceholder: string
    readonly sortLabel: string
    readonly sortBest: string
    readonly sortLatest: string
    readonly sortStars: string
    readonly sortCommits: string
    readonly sortName: string
    readonly languageLabel: string
    readonly allLanguages: string
    readonly showing: string
    readonly noResults: string
    readonly latestBadge: string
    readonly synced: string
  }
  readonly stats: {
    readonly title: string
    readonly intro: string
    readonly commits: string
    readonly repos: string
    readonly stars: string
    readonly forks: string
    readonly activity: string
    readonly range: string
    readonly range12: string
    readonly range26: string
    readonly range52: string
    readonly languages: string
    readonly languagesHint: string
    readonly hint: string
    readonly week: string
    readonly commitsCount: string
    readonly summary: string
    readonly empty: string
  }
  readonly about: { readonly title: string; readonly paragraphs: readonly string[] }
  readonly stack: {
    readonly title: string
    readonly intro: string
    readonly groups: readonly { readonly name: string; readonly items: readonly string[] }[]
  }
  readonly journey: { readonly title: string; readonly intro: string; readonly entries: readonly Entry[] }
  readonly method: {
    readonly title: string
    readonly intro: string
    readonly items: readonly { readonly title: string; readonly body: string }[]
  }
  readonly contact: {
    readonly title: string
    readonly body: string
    readonly discord: string
    readonly github: string
    readonly form: {
      readonly name: string
      readonly reply: string
      readonly replyHint: string
      readonly message: string
      readonly send: string
      readonly sending: string
      readonly sent: string
      readonly invalid: string
      readonly rate: string
      readonly unavailable: string
      readonly language: string
      readonly personal: string
      readonly spam: string
      readonly blocked: string
      readonly script: string
      readonly privacy: string
      readonly back: string
    }
  }
  readonly footer: { readonly built: string }
}