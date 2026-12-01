import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { repositories } from '../config/site.ts'
import { relativeTime } from '../stats/relative.ts'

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

export type Detail = {
  pushedAt: string
  at: number
  repo: Repo
  activity: { week: number; total: number }[]
  languages: [string, number][]
}

export type Stats = {
  weeks: number[]
  start: number
  languages: { name: string; bytes: number }[]
  stars: number
  forks: number
}

export type Snapshot = { fetchedAt: string; total: number; repos: Repo[]; stats?: Stats; details?: Record<string, Detail> }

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
  ago: string
  raw: { stars: number; forks: number; commits: number; pushed: number }
}

export type StatsView = {
  weeks: number[]
  labels: string[]
  languages: { name: string; percent: number }[]
  totals: { commits: string; repos: string; stars: string; forks: string }
  raw: { commits: number; repos: number; stars: number; forks: number }
}

export type ProjectsView = { total: string; items: ProjectView[]; stats: StatsView | null; synced: { iso: string; text: string } }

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
  readonly detailTtl: number
  readonly timeout: number
  readonly retryDelay: number
  readonly token: string | undefined
  readonly file: string | undefined
  readonly offline: boolean
}

type Json = Record<string, unknown>
type Cached = { etag: string; body: unknown; link: string | null }

const api = 'https://api.github.com'
const day = 86_400_000
const week = 604_800
const stringKeys = ['name', 'url', 'description', 'language', 'pushedAt', 'lastCommit'] as const
const numberKeys = ['stars', 'forks', 'commits'] as const

const isRecord = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const whole = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0)
const numbers = (value: unknown): value is number[] => Array.isArray(value) && value.every((item) => typeof item === 'number')

function isRepo(value: unknown): value is Repo {
  return isRecord(value) && stringKeys.every((key) => typeof value[key] === 'string') && numberKeys.every((key) => typeof value[key] === 'number')
}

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

function isDetail(value: unknown): value is Detail {
  return isRecord(value) && typeof value['pushedAt'] === 'string' && typeof value['at'] === 'number' && isRepo(value['repo']) && Array.isArray(value['activity']) && Array.isArray(value['languages'])
}

function isSnapshot(value: unknown): value is Snapshot {
  if (!isRecord(value) || typeof value['fetchedAt'] !== 'string' || typeof value['total'] !== 'number') return false
  if (value['stats'] !== undefined && !isStats(value['stats'])) return false
  if (value['details'] !== undefined && (!isRecord(value['details']) || !Object.values(value['details']).every(isDetail))) return false
  return Array.isArray(value['repos']) && value['repos'].every(isRepo)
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
  const days = Math.max(0, (now - Date.parse(repo.pushedAt)) / day)
  const recency = Number.isNaN(days) ? 0 : 60 * 0.5 ** (days / 45)
  return recency + repo.stars * 4 + repo.forks * 3
}

interface Rankable {
  readonly name: string
  readonly stars: number
  readonly forks: number
}

export function pick<T extends Rankable>(items: readonly T[], pinned: readonly string[], limit: number, now: number, activity: (item: T) => string): T[] {
  const chosen: T[] = []
  for (const name of pinned) {
    const found = items.find((item) => item.name === name)
    if (found !== undefined && !chosen.includes(found)) chosen.push(found)
  }
  const value = (item: T): number => score({ stars: item.stars, forks: item.forks, pushedAt: activity(item) }, now)
  const time = (item: T): number => Date.parse(activity(item)) || 0
  const rest = items.filter((item) => !chosen.includes(item)).sort((a, b) => value(b) - value(a) || time(b) - time(a))
  const ordered = [...chosen, ...rest].slice(0, limit)
  if (chosen.length === 0 && ordered.length > 1) {
    const newest = ordered.reduce((best, item) => (time(item) > time(best) ? item : best))
    return [newest, ...ordered.filter((item) => item !== newest)]
  }
  return ordered
}

function listed(item: unknown): Listed | undefined {
  if (!isRecord(item) || item['private'] === true || item['fork'] === true || item['archived'] === true) return undefined
  const name = text(item['name'])
  if (name === '') return undefined
  return {
    name,
    url: text(item['html_url']),
    description: text(item['description']).trim(),
    language: text(item['language']),
    stars: whole(item['stargazers_count']),
    forks: whole(item['forks_count']),
    pushedAt: text(item['pushed_at'])
  }
}

function isHuman(entry: unknown): boolean {
  if (!isRecord(entry)) return false
  const account = entry['author']
  if (isRecord(account) && (account['type'] === 'Bot' || text(account['login']).endsWith('[bot]'))) return false
  const commit = entry['commit']
  const author = isRecord(commit) ? commit['author'] : undefined
  return !(isRecord(author) && text(author['name']).endsWith('[bot]'))
}

function commitDate(entry: unknown): string {
  const commit = isRecord(entry) ? entry['commit'] : undefined
  const committer = isRecord(commit) ? commit['committer'] : undefined
  return isRecord(committer) ? text(committer['date']) : ''
}

function sane(iso: string, now: number): string {
  const time = Date.parse(iso)
  return Number.isNaN(time) || time > now + day ? '' : iso
}

export function toView(snapshot: Snapshot, locale: string, now = Date.now()): ProjectsView {
  const counts = new Intl.NumberFormat(locale)
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' })
  const when = (iso: string): string => {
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
    updated: when(repo.pushedAt),
    lastCommit: when(repo.lastCommit),
    ago: repo.lastCommit === '' ? '' : relativeTime(Date.parse(repo.lastCommit), now, locale),
    raw: { stars: repo.stars, forks: repo.forks, commits: repo.commits, pushed: Date.parse(repo.lastCommit || repo.pushedAt) || 0 }
  }))
  let stats: StatsView | null = null
  if (snapshot.stats !== undefined) {
    const known = snapshot.stats
    const bytes = known.languages.reduce((sum, language) => sum + language.bytes, 0)
    const raw = { commits: snapshot.repos.reduce((sum, repo) => sum + repo.commits, 0), repos: snapshot.total, stars: known.stars, forks: known.forks }
    stats = {
      weeks: known.weeks,
      labels: known.weeks.map((_, index) => dates.format((known.start + index * week) * 1000)),
      languages: known.languages.map((language) => ({ name: language.name, percent: bytes === 0 ? 0 : Math.round((language.bytes / bytes) * 1000) / 10 })),
      totals: { commits: counts.format(raw.commits), repos: counts.format(raw.repos), stars: counts.format(raw.stars), forks: counts.format(raw.forks) },
      raw
    }
  }
  const fetched = Date.parse(snapshot.fetchedAt)
  return {
    total: counts.format(snapshot.total),
    items,
    stats,
    synced: { iso: snapshot.fetchedAt, text: Number.isNaN(fetched) ? '' : relativeTime(fetched, now, locale) }
  }
}

export function createGithub(overrides: Partial<GithubOptions> = {}) {
  const options: GithubOptions = {
    user: repositories.user,
    pinned: repositories.pinned,
    exclude: repositories.exclude,
    limit: repositories.limit,
    fetch: globalThis.fetch,
    now: Date.now,
    ttl: 10 * 60_000,
    detailTtl: 6 * 3_600_000,
    timeout: 5000,
    retryDelay: 1500,
    token: process.env['GITHUB_TOKEN'] || undefined,
    file: '.data/github.json',
    offline: process.env['GITHUB_OFFLINE'] === '1',
    ...overrides
  }

  const cache = new Map<string, Cached>()
  const memory = new Map<string, Detail>()
  let snapshot: Snapshot | undefined
  let expires = 0
  let limitedUntil = 0
  let inflight: Promise<Snapshot | undefined> | undefined

  async function request(path: string): Promise<Cached> {
    const known = cache.get(path)
    const headers: Record<string, string> = {
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': `${options.user}-website`
    }
    if (options.token !== undefined) headers['authorization'] = `Bearer ${options.token}`
    if (known !== undefined) headers['if-none-match'] = known.etag
    const response = await options.fetch(`${api}${path}`, { headers, signal: AbortSignal.timeout(options.timeout) })
    if (response.status === 304 && known !== undefined) return known
    // 202 means GitHub is still computing a statistic. There is no body yet.
    if (response.status === 202) return { etag: '', body: undefined, link: null }
    if (response.status === 403 || response.status === 429) {
      const reset = Number(response.headers.get('x-ratelimit-reset'))
      if (response.headers.get('x-ratelimit-remaining') === '0' && reset > 0) limitedUntil = reset * 1000
      throw new Error(`GitHub answered ${response.status} for ${path}`)
    }
    if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${path}`)
    const entry: Cached = { etag: response.headers.get('etag') ?? '', body: await response.json(), link: response.headers.get('link') }
    if (entry.etag !== '') cache.set(path, entry)
    return entry
  }

  async function withCommits(item: Listed, now: number): Promise<Repo> {
    const base = `/repos/${options.user}/${encodeURIComponent(item.name)}/commits`
    const [recent, count] = await Promise.all([request(`${base}?per_page=15`), request(`${base}?per_page=1`)])
    const entry = (Array.isArray(recent.body) ? recent.body : []).find(isHuman)
    return {
      ...item,
      commits: lastPage(count.link) ?? (Array.isArray(count.body) ? count.body.length : 0),
      lastCommit: entry === undefined ? '' : sane(commitDate(entry), now)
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

  async function detailFor(item: Listed, now: number): Promise<Detail | undefined> {
    const known = memory.get(item.name)
    if (known !== undefined && known.pushedAt === item.pushedAt && now - known.at < options.detailTtl) {
      const repo = { ...known.repo, url: item.url, description: item.description, language: item.language, stars: item.stars, forks: item.forks }
      return { ...known, repo }
    }
    try {
      const [repo, weeks, languages] = await Promise.all([withCommits(item, now), activity(item.name), languagesOf(item.name)])
      const detail: Detail = { pushedAt: item.pushedAt, at: now, repo, activity: weeks, languages }
      memory.set(item.name, detail)
      return detail
    } catch (error) {
      console.warn('[github]', error)
      return known
    }
  }

  function collect(chosen: readonly Detail[], candidates: readonly Listed[], now: number): Stats | undefined {
    const weeks = new Map<number, number>()
    for (const detail of chosen) {
      for (const entry of detail.activity) if (entry.week * 1000 <= now + 7 * day) weeks.set(entry.week, (weeks.get(entry.week) ?? 0) + entry.total)
    }
    const known = [...weeks.keys()].sort((a, b) => a - b)
    const first = known[0]
    const last = known.at(-1)
    const series: number[] = []
    if (first !== undefined && last !== undefined) for (let at = first; at <= last; at += week) series.push(weeks.get(at) ?? 0)
    const recent = series.slice(-52)
    const bytes = new Map<string, number>()
    for (const detail of chosen) for (const [name, size] of detail.languages) bytes.set(name, (bytes.get(name) ?? 0) + size)
    const ranked = [...bytes.entries()].sort((a, b) => b[1] - a[1])
    const top = ranked.slice(0, 6).map(([name, size]) => ({ name, bytes: size }))
    const other = ranked.slice(6).reduce((sum, [, size]) => sum + size, 0)
    if (other > 0) top.push({ name: 'Other', bytes: other })
    if (recent.length === 0 && top.length === 0) return undefined
    return {
      weeks: recent,
      start: (last ?? 0) - Math.max(0, recent.length - 1) * week,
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
    const now = options.now()
    const excluded = new Set(options.exclude)
    const candidates = (Array.isArray(list.body) ? list.body : [])
      .map(listed)
      .filter((item): item is Listed => item !== undefined && !excluded.has(item.name))
    const shortlist = pick(candidates, options.pinned, options.limit + 6, now, (item) => item.pushedAt)
    const details = (await Promise.all(shortlist.map((item) => detailFor(item, now)))).filter((detail): detail is Detail => detail !== undefined)
    if (details.length === 0) throw new Error('GitHub returned no public repository')
    const ranked = pick(details.map((detail) => detail.repo), options.pinned, options.limit, now, (repo) => repo.lastCommit)
    const chosen = ranked.map((repo) => details.find((detail) => detail.repo.name === repo.name)).filter((detail): detail is Detail => detail !== undefined)
    const stats = collect(chosen, candidates, now)
    const total = profile !== undefined && isRecord(profile.body) ? whole(profile.body['public_repos']) : 0
    return {
      fetchedAt: new Date(now).toISOString(),
      total: total || candidates.length,
      repos: ranked,
      ...(stats === undefined ? {} : { stats }),
      details: Object.fromEntries(details.map((detail) => [detail.repo.name, detail]))
    }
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

  const restored: Promise<void> =
    options.file === undefined || options.offline
      ? Promise.resolve()
      : readFile(options.file, 'utf8')
          .then((raw) => {
            const parsed: unknown = JSON.parse(raw)
            if (!isSnapshot(parsed) || snapshot !== undefined) return
            snapshot = parsed
            for (const [name, detail] of Object.entries(parsed.details ?? {})) memory.set(name, detail)
          })
          .catch(() => undefined)

  function refresh(): Promise<Snapshot | undefined> {
    inflight ??= load()
      .then(
        (next) => {
          snapshot = next
          expires = options.now() + options.ttl
          void persist(next)
          return next
        },
        (error: unknown) => {
          expires = Math.max(options.now() + 60_000, limitedUntil)
          console.warn('[github] refresh failed, keeping the previous data', error)
          return snapshot
        }
      )
      .finally(() => {
        inflight = undefined
      })
    return inflight
  }

  async function get(): Promise<Snapshot | undefined> {
    if (options.offline) return undefined
    await restored
    const now = options.now()
    if (snapshot !== undefined && now < expires) return snapshot
    if (now < limitedUntil) return snapshot
    const pending = refresh()
    return snapshot ?? pending
  }

  return { get, warm: (): void => void get() }
}

export const github = createGithub()