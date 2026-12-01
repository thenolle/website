import { describe, expect, test } from 'bun:test'
import { createGithub, lastPage, pick, score, toView, type Listed } from '../src/server/github.ts'

const link = '<https://api.github.com/repositories/1/commits?per_page=1&page=2>; rel="next", <https://api.github.com/repositories/1/commits?per_page=1&page=57>; rel="last"'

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
  repo('epsilon', { description: null, stargazers_count: 99 }),
  repo('nolly', { stargazers_count: 99 }),
  repo('zeta', { private: true, stargazers_count: 99 }),
  repo('old', { pushed_at: '2020-01-01T00:00:00Z' })
]

function fakeFetch(calls: string[]): typeof fetch {
  const handler = async (input: string | URL | Request): Promise<Response> => {
    const url = String(input)
    calls.push(url)
    if (url.includes('/users/nolly/repos')) return Response.json(listing)
    if (url.endsWith('/users/nolly')) return Response.json({ public_repos: 41 })
    if (url.includes('/stats/commit_activity')) return Response.json([{ week: 1_700_006_400, total: 2, days: [] }, { week: 1_700_611_200, total: 3, days: [] }])
    if (url.includes('/languages')) return Response.json({ TypeScript: 3000, Shell: 1000 })
    if (url.includes('/commits')) return Response.json([{ commit: { committer: { date: '2026-11-20T10:00:00Z' } } }], { headers: { link } })
    return Response.json({ message: 'Not Found' }, { status: 404 })
  }
  return handler as unknown as typeof fetch
}

const base = { user: 'nolly', pinned: [], exclude: ['nolly'], limit: 9, file: undefined, offline: false, ttl: 1000, timeout: 1000, retryDelay: 0, now: () => today }

describe('github', () => {
  test('reads the commit count from the Link header', () => {
    expect(lastPage(link)).toBe(57)
    expect(lastPage(null)).toBeUndefined()
    expect(lastPage('<https://api.github.com/x?page=1>; rel="prev"')).toBeUndefined()
  })

  test('recent work counts most, then stars and forks', () => {
    const at = (days: number): string => new Date(today - days * 86_400_000).toISOString()
    expect(score({ stars: 0, forks: 0, pushedAt: at(0) }, today)).toBeCloseTo(60)
    expect(score({ stars: 0, forks: 0, pushedAt: at(45) }, today)).toBeCloseTo(30)
    expect(score({ stars: 0, forks: 0, pushedAt: at(450) }, today)).toBeLessThan(0.1)
    expect(score({ stars: 5, forks: 2, pushedAt: at(450) }, today)).toBeGreaterThan(25)
    expect(score({ stars: 0, forks: 0, pushedAt: at(1) }, today)).toBeGreaterThan(score({ stars: 10, forks: 0, pushedAt: at(450) }, today))
  })

  test('pick puts pinned repositories first, respects the limit and leads with the newest', () => {
    const item = (name: string, stars: number, pushedAt: string): Listed => ({ name, url: '', description: 'x', language: '', stars, forks: 0, pushedAt })
    const all = [item('a', 5, '2026-11-01T00:00:00Z'), item('b', 3, '2026-11-29T00:00:00Z'), item('c', 1, '2026-11-02T00:00:00Z')]
    expect(pick(all, [], 9, today).map((entry) => entry.name)[0]).toBe('b')
    expect(pick(all, ['c', 'missing'], 2, today).map((entry) => entry.name)).toEqual(['c', 'b'])
  })

  test('lists public, original, described, non-archived repositories, newest first', async () => {
    const snapshot = await createGithub({ ...base, fetch: fakeFetch([]) }).get()
    expect(snapshot?.repos.map((entry) => entry.name)).toEqual(['beta', 'alpha', 'old'])
    expect(snapshot?.total).toBe(41)
    expect(snapshot?.repos[1]).toMatchObject({ stars: 1234, commits: 57, lastCommit: '2026-11-20T10:00:00Z', description: 'About alpha' })
  })

  test('collects weekly commits, languages and totals for the stats section', async () => {
    const snapshot = await createGithub({ ...base, fetch: fakeFetch([]) }).get()
    expect(snapshot?.stats?.weeks).toEqual([6, 9])
    expect(snapshot?.stats?.languages).toEqual([{ name: 'TypeScript', bytes: 9000 }, { name: 'Shell', bytes: 3000 }])
    expect(snapshot?.stats?.stars).toBe(1236)
    if (snapshot === undefined) throw new Error('no snapshot')
    const view = toView(snapshot, 'en').stats
    expect(view?.languages).toEqual([{ name: 'TypeScript', percent: 75 }, { name: 'Shell', percent: 25 }])
    expect(view?.totals.commits).toBe('171')
    expect(view?.labels).toHaveLength(2)
  })

  test('pinned repositories and the limit are honoured', async () => {
    const snapshot = await createGithub({ ...base, pinned: ['old'], limit: 2, fetch: fakeFetch([]) }).get()
    expect(snapshot?.repos.map((entry) => entry.name)).toEqual(['old', 'alpha'])
  })

  test('serves from the cache until the ttl runs out', async () => {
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
    expect(calls.length).toBeGreaterThan(first)
  })

  test('returns nothing when offline or when GitHub never answers', async () => {
    expect(await createGithub({ ...base, offline: true, fetch: fakeFetch([]) }).get()).toBeUndefined()
    const failing = (async () => new Response('nope', { status: 500 })) as unknown as typeof fetch
    expect(await createGithub({ ...base, fetch: failing }).get()).toBeUndefined()
  })

  test('formats numbers and dates for the visitor language', async () => {
    const snapshot = await createGithub({ ...base, fetch: fakeFetch([]) }).get()
    if (snapshot === undefined) throw new Error('no snapshot')
    const english = toView(snapshot, 'en')
    const french = toView(snapshot, 'fr')
    expect(english.total).toBe('41')
    expect(english.items[1]?.stars).toBe('1,234')
    expect(english.items[1]?.raw.stars).toBe(1234)
    expect(english.items[1]?.updated).toContain('2026')
    expect(french.items[1]?.updated).not.toBe(english.items[1]?.updated)
  })
})