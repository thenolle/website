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
  }
  readonly a11y: {
    readonly skipToContent: string
    readonly language: string
    readonly sections: string
  }
  readonly nav: {
    readonly about: string
    readonly stack: string
    readonly journey: string
    readonly method: string
    readonly projects: string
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
  readonly projects: { readonly title: string; readonly intro: string; readonly cta: string }
  readonly contact: { readonly title: string; readonly body: string; readonly discord: string; readonly github: string }
  readonly footer: { readonly built: string }
}