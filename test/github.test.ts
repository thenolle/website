import { describe, expect, test } from 'bun:test'
import { createGithub, lastPage, pick, score, toView, type Listed } from '../src/server/github.ts'

const link =
  '<https://api.github.com/repositories/1/commits?per_page=1&page=2>; rel="next", <https://api.github.com/repositories/1/commits?per_page=1&page=57>; rel="last"'

const today = Date.parse('2026-11-30T00:00:00Z')

function repo(name: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name,
    html_url: `https://github.com/nolly/${name}`,
    description: `About ${name}`,
    language: 'TypeScript',
    stargazers_count: 0,
    forks_count: 0,
    pushed_at: '2026-11-20T10:00:00Z',
    private: false,
    fork: false,
    archived: false,
    ...extra
  }
}

const listing = [
  repo('alpha', { stargazers_count: 1234 }),
  repo('beta', { stargazers_count: 1, pushed_at: '2026-11-28T10:00:00Z' }),
  repo('gamma', { fork: true, stargazers_count: 99 }),
  repo('delta', { archived: true, stargazers_count: 99 }),
  repo('epsilon', { description: null }),
  repo('nolly', { stargazers_count: 99 }),
  repo('zeta', { private: true, stargazers_count: 99 }),
  repo('old', { pushed_at: '2020-01-01T00:00:00Z' })
]

const commit = (date: string, bot = false): Record<string, unknown> => ({
  author: { login: bot ? 'dependabot[bot]' : 'nolly', type: bot ? 'Bot' : 'User' },
  commit: { author: { name: bot ? 'dependabot[bot]' : 'Nolly' }, committer: { date } }
})

function fakeFetch(calls: string[], options: { limited?: boolean } = {}): typeof fetch {
  const handler = async (input: string | URL | Request): Promise<Response> => {
    const url = String(input)
    calls.push(url)
    if (options.limited === true) return new Response('limited', { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(today / 1000) + 3600) } })
    if (url.includes('/users/nolly/repos')) return Response.json(listing)
    if (url.endsWith('/users/nolly')) return Response.json({ public_repos: 41 })
    if (url.includes('/stats/commit_activity')) return Response.json([{ week: 1_700_006_400, total: 2, days: [] }, { week: 1_700_611_200, total: 3, days: [] }])
    if (url.includes('/languages')) return Response.json({ TypeScript: 3000, Shell: 1000 })
    if (url.includes('/beta/commits')) return Response.json([commit('2027-05-01T00:00:00Z')], { headers: { link } })
    if (url.includes('per_page=15')) return Response.json([commit('2026-11-29T10:00:00Z', true), commit('2026-11-20T10:00:00Z')])
    if (url.includes('/commits')) return Response.json([commit('2026-11-29T10:00:00Z', true)], { headers: { link } })
    return Response.json({ message: 'Not Found' }, { status: 404 })
  }
  return handler as unknown as typeof fetch
}

const base = { user: 'nolly', pinned: [], exclude: ['nolly'], limit: 9, file: undefined, offline: false, ttl: 1000, detailTtl: 10_000, timeout: 1000, retryDelay: 0, token: undefined, now: () => today }

describe('github', () => {
  test('reads the commit count from the Link header', () => {
    expect(lastPage(link)).toBe(57)
    expect(lastPage(null)).toBeUndefined()
  })

  test('recent work counts most, then stars and forks', () => {
    const at = (days: number): string => new Date(today - days * 86_400_000).toISOString()
    expect(score({ stars: 0, forks: 0, pushedAt: at(0) }, today)).toBeCloseTo(60)
    expect(score({ stars: 0, forks: 0, pushedAt: at(45) }, today)).toBeCloseTo(30)
    expect(score({ stars: 0, forks: 0, pushedAt: '' }, today)).toBe(0)
    expect(score({ stars: 0, forks: 0, pushedAt: at(1) }, today)).toBeGreaterThan(score({ stars: 10, forks: 0, pushedAt: at(450) }, today))
  })

  test('pick puts pinned repositories first, respects the limit and leads with the newest', () => {
    const item = (name: string, stars: number, pushedAt: string): Listed => ({ name, url: '', description: 'x', language: '', stars, forks: 0, pushedAt })
    const all = [item('a', 5, '2026-11-01T00:00:00Z'), item('b', 3, '2026-11-29T00:00:00Z'), item('c', 1, '2026-11-02T00:00:00Z')]
    const when = (entry: Listed): string => entry.pushedAt
    expect(pick(all, [], 9, today, when)[0]?.name).toBe('b')
    expect(pick(all, ['c', 'missing'], 2, today, when).map((entry) => entry.name)).toEqual(['c', 'b'])
  })

  test('lists public original repositories, keeps those without a description, and ranks an unknown date last', async () => {
    const snapshot = await createGithub({ ...base, fetch: fakeFetch([]) }).get()
    expect(snapshot?.repos.map((entry) => entry.name)).toEqual(['alpha', 'epsilon', 'old', 'beta'])
    expect(snapshot?.repos.find((entry) => entry.name === 'epsilon')?.description).toBe('')
    expect(snapshot?.total).toBe(41)
  })

  test('the last commit is the latest one by a person, and future dates are dropped', async () => {
    const snapshot = await createGithub({ ...base, fetch: fakeFetch([]) }).get()
    const alpha = snapshot?.repos.find((entry) => entry.name === 'alpha')
    expect(alpha).toMatchObject({ stars: 1234, commits: 57, lastCommit: '2026-11-20T10:00:00Z' })
    expect(snapshot?.repos.find((entry) => entry.name === 'beta')?.lastCommit).toBe('')
  })

  test('collects weekly commits, languages and totals for the stats section', async () => {
    const snapshot = await createGithub({ ...base, fetch: fakeFetch([]) }).get()
    expect(snapshot?.stats?.weeks).toEqual([8, 12])
    expect(snapshot?.stats?.languages[0]).toEqual({ name: 'TypeScript', bytes: 12_000 })
    expect(snapshot?.stats?.stars).toBe(1235)
    if (snapshot === undefined) throw new Error('no snapshot')
    const view = toView(snapshot, 'en', today)
    expect(view.stats?.labels).toHaveLength(2)
    expect(view.stats?.languages[0]).toEqual({ name: 'TypeScript', percent: 75 })
  })

  test('the view says how long ago things happened', async () => {
    const snapshot = await createGithub({ ...base, fetch: fakeFetch([]) }).get()
    if (snapshot === undefined) throw new Error('no snapshot')
    const alpha = toView(snapshot, 'en', today).items.find((entry) => entry.name === 'alpha')
    expect(alpha?.ago).toBe('10 days ago')
    expect(toView(snapshot, 'fr', today).items.find((entry) => entry.name === 'alpha')?.ago).toContain('10 jours')
    expect(toView(snapshot, 'en', today + 5 * 60_000).synced.text).toBe('5 minutes ago')
  })

  test('pinned repositories and the limit are honoured', async () => {
    const snapshot = await createGithub({ ...base, pinned: ['old'], limit: 2, fetch: fakeFetch([]) }).get()
    expect(snapshot?.repos.map((entry) => entry.name)[0]).toBe('old')
    expect(snapshot?.repos).toHaveLength(2)
  })

  test('refreshes the list often but only asks again about repositories that changed', async () => {
    const calls: string[] = []
    let now = today
    const github = createGithub({ ...base, fetch: fakeFetch(calls), now: () => now })
    await github.get()
    const first = calls.length
    now = today + 500
    await github.get()
    expect(calls.length).toBe(first)
    now = today + 2000
    await github.get()
    await Bun.sleep(20)
    expect(calls.length - first).toBe(2)
  })

  test('keeps serving what it has while GitHub limits requests, and stops asking until the reset', async () => {
    const calls: string[] = []
    const github = createGithub({ ...base, fetch: fakeFetch(calls, { limited: true }) })
    expect(await github.get()).toBeUndefined()
    const asked = calls.length
    expect(await github.get()).toBeUndefined()
    expect(calls.length).toBe(asked)
  })

  test('returns nothing when offline or when GitHub never answers', async () => {
    expect(await createGithub({ ...base, offline: true, fetch: fakeFetch([]) }).get()).toBeUndefined()
    const failing = (async () => new Response('nope', { status: 500 })) as unknown as typeof fetch
    expect(await createGithub({ ...base, fetch: failing }).get()).toBeUndefined()
  })

  test('formats numbers and dates for the visitor language', async () => {
    const snapshot = await createGithub({ ...base, fetch: fakeFetch([]) }).get()
    if (snapshot === undefined) throw new Error('no snapshot')
    const english = toView(snapshot, 'en', today)
    const french = toView(snapshot, 'fr', today)
    const alpha = (view: typeof english): string | undefined => view.items.find((entry) => entry.name === 'alpha')?.stars
    expect(english.total).toBe('41')
    expect(alpha(english)).toBe('1,234')
    expect(english.items.find((entry) => entry.name === 'alpha')?.lastCommit).toContain('2026')
    expect(french.items.find((entry) => entry.name === 'alpha')?.lastCommit).not.toBe(english.items.find((entry) => entry.name === 'alpha')?.lastCommit)
  })
})