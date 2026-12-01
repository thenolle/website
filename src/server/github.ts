import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { repositories } from '../config/site.ts'

export type Repo = {
  name: string
  url: string
  description: string
  language: string
  stars: number
  forks: number
  commits: number
  pushedAt: string
  lastCommit: string
}

export type Stats = {
  weeks: number[]
  start: number
  languages: { name: string; bytes: number }[]
  stars: number
  forks: number
}

export type Snapshot = { fetchedAt: string; total: number; repos: Repo[]; stats?: Stats }

export type ProjectView = {
  name: string
  url: string
  description: string
  language: string
  stars: string
  forks: string
  commits: string
  updated: string
  lastCommit: string
  raw: { stars: number; forks: number; commits: number; pushed: number }
}

export type StatsView = {
  weeks: number[]
  labels: string[]
  languages: { name: string; percent: number }[]
  totals: { commits: string; repos: string; stars: string; forks: string }
  raw: { commits: number; repos: number; stars: number; forks: number }
}

export type ProjectsView = { total: string; items: ProjectView[]; stats: StatsView | null }

export interface Listed {
  readonly name: string
  readonly url: string
  readonly description: string
  readonly language: string
  readonly stars: number
  readonly forks: number
  readonly pushedAt: string
}

export interface GithubOptions {
  readonly user: string
  readonly pinned: readonly string[]
  readonly exclude: readonly string[]
  readonly limit: number
  readonly fetch: typeof fetch
  readonly now: () => number
  readonly ttl: number
  readonly timeout: number
  readonly retryDelay: number
  readonly file: string | undefined
  readonly offline: boolean
}

type Json = Record<string, unknown>
type Cached = { etag: string; body: unknown; link: string | null }

const api = 'https://api.github.com'
const stringKeys = ['name', 'url', 'description', 'language', 'pushedAt', 'lastCommit'] as const
const numberKeys = ['stars', 'forks', 'commits'] as const

const isRecord = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const whole = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0)
const numbers = (value: unknown): value is number[] => Array.isArray(value) && value.every((item) => typeof item === 'number')

function isStats(value: unknown): value is Stats {
  return (
    isRecord(value) &&
    numbers(value['weeks']) &&
    typeof value['start'] === 'number' &&
    typeof value['stars'] === 'number' &&
    typeof value['forks'] === 'number' &&
    Array.isArray(value['languages']) &&
    value['languages'].every((item: unknown) => isRecord(item) && typeof item['name'] === 'string' && typeof item['bytes'] === 'number')
  )
}

function isSnapshot(value: unknown): value is Snapshot {
  if (!isRecord(value) || typeof value['fetchedAt'] !== 'string' || typeof value['total'] !== 'number') return false
  if (value['stats'] !== undefined && !isStats(value['stats'])) return false
  const repos = value['repos']
  return (
    Array.isArray(repos) &&
    repos.every(
      (repo: unknown) =>
        isRecord(repo) && stringKeys.every((key) => typeof repo[key] === 'string') && numberKeys.every((key) => typeof repo[key] === 'number')
    )
  )
}

export function lastPage(link: string | null): number | undefined {
  if (link === null) return undefined
  for (const part of link.split(',')) {
    if (!/rel="last"/.test(part)) continue
    const target = /<([^>]+)>/.exec(part)?.[1]
    if (target === undefined) continue
    try {
      const page = Number(new URL(target).searchParams.get('page'))
      if (Number.isInteger(page) && page > 0) return page
    } catch {
      continue
    }
  }
  return undefined
}

export function score(repo: Pick<Listed, 'stars' | 'forks' | 'pushedAt'>, now: number): number {
  const days = Math.max(0, (now - Date.parse(repo.pushedAt)) / 86_400_000)
  const recency = Number.isNaN(days) ? 0 : 60 * 0.5 ** (days / 45)
  return recency + repo.stars * 4 + repo.forks * 3
}

export function pick(candidates: readonly Listed[], pinned: readonly string[], limit: number, now: number): Listed[] {
  const chosen: Listed[] = []
  for (const name of pinned) {
    const found = candidates.find((item) => item.name === name)
    if (found !== undefined && !chosen.includes(found)) chosen.push(found)
  }
  const rest = candidates.filter((item) => !chosen.includes(item)).sort((a, b) => score(b, now) - score(a, now) || Date.parse(b.pushedAt) - Date.parse(a.pushedAt))
  const ordered = [...chosen, ...rest].slice(0, limit)
  if (chosen.length === 0 && ordered.length > 1) {
    const newest = ordered.reduce((best, item) => (Date.parse(item.pushedAt) > Date.parse(best.pushedAt) ? item : best))
    return [newest, ...ordered.filter((item) => item !== newest)]
  }
  return ordered
}

function listed(item: unknown): Listed | undefined {
  if (!isRecord(item) || item['private'] === true || item['fork'] === true || item['archived'] === true) return undefined
  const name = text(item['name'])
  const description = text(item['description']).trim()
  if (name === '' || description === '') return undefined
  return {
    name,
    url: text(item['html_url']),
    description,
    language: text(item['language']),
    stars: whole(item['stargazers_count']),
    forks: whole(item['forks_count']),
    pushedAt: text(item['pushed_at'])
  }
}

export function toView(snapshot: Snapshot, locale: string): ProjectsView {
  const counts = new Intl.NumberFormat(locale)
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' })
  const day = (iso: string): string => {
    const time = Date.parse(iso)
    return Number.isNaN(time) ? '' : dates.format(time)
  }
  const items = snapshot.repos.map((repo) => ({
    name: repo.name,
    url: repo.url,
    description: repo.description,
    language: repo.language,
    stars: counts.format(repo.stars),
    forks: counts.format(repo.forks),
    commits: counts.format(repo.commits),
    updated: day(repo.pushedAt),
    lastCommit: day(repo.lastCommit),
    raw: { stars: repo.stars, forks: repo.forks, commits: repo.commits, pushed: Date.parse(repo.pushedAt) || 0 }
  }))
  const stats = snapshot.stats
  let view: StatsView | null = null
  if (stats !== undefined) {
    const bytes = stats.languages.reduce((sum, language) => sum + language.bytes, 0)
    const raw = { commits: snapshot.repos.reduce((sum, repo) => sum + repo.commits, 0), repos: snapshot.total, stars: stats.stars, forks: stats.forks }
    view = {
      weeks: stats.weeks,
      labels: stats.weeks.map((_, index) => dates.format((stats.start + index * 604_800) * 1000)),
      languages: stats.languages.map((language) => ({ name: language.name, percent: bytes === 0 ? 0 : Math.round((language.bytes / bytes) * 1000) / 10 })),
      totals: { commits: counts.format(raw.commits), repos: counts.format(raw.repos), stars: counts.format(raw.stars), forks: counts.format(raw.forks) },
      raw
    }
  }
  return { total: counts.format(snapshot.total), items, stats: view }
}

export function createGithub(overrides: Partial<GithubOptions> = {}) {
  const options: GithubOptions = {
    user: repositories.user,
    pinned: repositories.pinned,
    exclude: repositories.exclude,
    limit: repositories.limit,
    fetch: globalThis.fetch,
    now: Date.now,
    ttl: 60 * 60_000,
    timeout: 5000,
    retryDelay: 1500,
    file: '.data/github.json',
    offline: process.env['GITHUB_OFFLINE'] === '1',
    ...overrides
  }

  const cache = new Map<string, Cached>()
  let snapshot: Snapshot | undefined
  let expires = 0
  let inflight: Promise<Snapshot | undefined> | undefined

  async function request(path: string): Promise<Cached> {
    const known = cache.get(path)
    const headers: Record<string, string> = {
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': `${options.user}-website`
    }
    if (known !== undefined) headers['if-none-match'] = known.etag
    const response = await options.fetch(`${api}${path}`, { headers, signal: AbortSignal.timeout(options.timeout) })
    if (response.status === 304 && known !== undefined) return known
    if (response.status === 202) return { etag: '', body: undefined, link: null }
    if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${path}`)
    const entry: Cached = { etag: response.headers.get('etag') ?? '', body: await response.json(), link: response.headers.get('link') }
    if (entry.etag !== '') cache.set(path, entry)
    return entry
  }

  async function withCommits(item: Listed): Promise<Repo> {
    const commits = await request(`/repos/${options.user}/${encodeURIComponent(item.name)}/commits?per_page=1`)
    const latest: unknown = Array.isArray(commits.body) ? commits.body[0] : undefined
    const commit = isRecord(latest) ? latest['commit'] : undefined
    const committer = isRecord(commit) ? commit['committer'] : undefined
    return {
      ...item,
      commits: lastPage(commits.link) ?? (Array.isArray(commits.body) ? commits.body.length : 0),
      lastCommit: isRecord(committer) ? text(committer['date']) : ''
    }
  }

  async function activity(name: string): Promise<{ week: number; total: number }[]> {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const entry = await request(`/repos/${options.user}/${encodeURIComponent(name)}/stats/commit_activity`).catch(() => undefined)
      if (entry === undefined) return []
      if (Array.isArray(entry.body)) {
        return entry.body.flatMap((item: unknown) =>
          isRecord(item) && typeof item['week'] === 'number' && typeof item['total'] === 'number' ? [{ week: item['week'], total: item['total'] }] : []
        )
      }
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, options.retryDelay))
    }
    return []
  }

  async function languagesOf(name: string): Promise<[string, number][]> {
    const entry = await request(`/repos/${options.user}/${encodeURIComponent(name)}/languages`).catch(() => undefined)
    if (entry === undefined || !isRecord(entry.body)) return []
    return Object.entries(entry.body).filter((pair): pair is [string, number] => typeof pair[1] === 'number')
  }

  async function collect(chosen: readonly Listed[], candidates: readonly Listed[]): Promise<Stats | undefined> {
    const [activities, languages] = await Promise.all([
      Promise.all(chosen.map((item) => activity(item.name))),
      Promise.all(chosen.map((item) => languagesOf(item.name)))
    ])
    const weeks = new Map<number, number>()
    for (const list of activities) for (const entry of list) weeks.set(entry.week, (weeks.get(entry.week) ?? 0) + entry.total)
    const keys = [...weeks.keys()].sort((a, b) => a - b).slice(-52)
    const bytes = new Map<string, number>()
    for (const set of languages) for (const [name, size] of set) bytes.set(name, (bytes.get(name) ?? 0) + size)
    const ranked = [...bytes.entries()].sort((a, b) => b[1] - a[1])
    const top = ranked.slice(0, 6).map(([name, size]) => ({ name, bytes: size }))
    const other = ranked.slice(6).reduce((sum, [, size]) => sum + size, 0)
    if (other > 0) top.push({ name: 'Other', bytes: other })
    if (keys.length === 0 && top.length === 0) return undefined
    return {
      weeks: keys.map((key) => weeks.get(key) ?? 0),
      start: keys[0] ?? 0,
      languages: top,
      stars: candidates.reduce((sum, item) => sum + item.stars, 0),
      forks: candidates.reduce((sum, item) => sum + item.forks, 0)
    }
  }

  async function load(): Promise<Snapshot> {
    const [profile, list] = await Promise.all([
      request(`/users/${options.user}`).catch(() => undefined),
      request(`/users/${options.user}/repos?per_page=100&sort=pushed&type=owner`)
    ])
    const excluded = new Set(options.exclude)
    const candidates = (Array.isArray(list.body) ? list.body : []).map(listed).filter((item): item is Listed => item !== undefined && !excluded.has(item.name))
    const chosen = pick(candidates, options.pinned, options.limit, options.now())

    const results = await Promise.allSettled(chosen.map(withCommits))
    const repos: Repo[] = []
    for (const result of results) {
      if (result.status === 'fulfilled') repos.push(result.value)
      else console.warn('[github]', result.reason)
    }
    if (repos.length === 0) throw new Error('GitHub returned no public repository')
    const stats = await collect(chosen, candidates).catch(() => undefined)
    const total = profile !== undefined && isRecord(profile.body) ? whole(profile.body['public_repos']) : 0
    return { fetchedAt: new Date(options.now()).toISOString(), total: total || candidates.length, repos, ...(stats === undefined ? {} : { stats }) }
  }

  async function persist(next: Snapshot): Promise<void> {
    if (options.file === undefined) return
    try {
      await mkdir(dirname(options.file), { recursive: true })
      await writeFile(options.file, JSON.stringify(next))
    } catch (error) {
      console.warn('[github] could not write the cache file', error)
    }
  }

  const restored: Promise<void> = options.file === undefined || options.offline ? Promise.resolve() : readFile(options.file, 'utf8').then((raw) => {
    const parsed: unknown = JSON.parse(raw)
    if (isSnapshot(parsed) && snapshot === undefined) snapshot = parsed
  }).catch(() => undefined)

  function refresh(): Promise<Snapshot | undefined> {
    inflight ??= load().then((next) => {
      snapshot = next
      expires = options.now() + options.ttl
      void persist(next)
      return next
    }, (error: unknown) => {
      expires = options.now() + 60_000
      console.warn('[github] refresh failed, keeping the previous data', error)
      return snapshot
    }).finally(() => {
      inflight = undefined
    })
    return inflight
  }

  async function get(): Promise<Snapshot | undefined> {
    if (options.offline) return undefined
    await restored
    if (snapshot !== undefined && options.now() < expires) return snapshot
    const pending = refresh()
    return snapshot ?? pending
  }

  return { get, warm: (): void => void get() }
}

export const github = createGithub()