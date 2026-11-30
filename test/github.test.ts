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
    if (url.includes('/commits')) return Response.json([{ commit: { committer: { date: '2026-11-20T10:00:00Z' } } }], { headers: { link } })
    return Response.json({ message: 'Not Found' }, { status: 404 })
  }
  return handler as unknown as typeof fetch
}

const base = { user: 'nolly', pinned: [], exclude: ['nolly'], limit: 9, file: undefined, offline: false, ttl: 1000, timeout: 1000, now: () => today }

describe('github', () => {
  test('reads the commit count from the Link header', () => {
    expect(lastPage(link)).toBe(57)
    expect(lastPage(null)).toBeUndefined()
    expect(lastPage('<https://api.github.com/x?page=1>; rel="prev"')).toBeUndefined()
  })

  test('scores stars and forks first and recency second', () => {
    const at = (days: number): string => new Date(today - days * 86_400_000).toISOString()
    expect(score({ stars: 0, forks: 0, pushedAt: at(10) }, today)).toBe(3)
    expect(score({ stars: 0, forks: 0, pushedAt: at(60) }, today)).toBe(2)
    expect(score({ stars: 0, forks: 0, pushedAt: at(200) }, today)).toBe(1)
    expect(score({ stars: 0, forks: 0, pushedAt: at(800) }, today)).toBe(0)
    expect(score({ stars: 2, forks: 1, pushedAt: at(800) }, today)).toBe(8)
  })

  test('pick puts pinned repositories first and respects the limit', () => {
    const item = (name: string, stars: number): Listed => ({ name, url: '', description: 'x', language: '', stars, forks: 0, pushedAt: '2026-11-20T00:00:00Z' })
    const all = [item('a', 5), item('b', 3), item('c', 1)]
    expect(pick(all, [], 9, today).map((entry) => entry.name)).toEqual(['a', 'b', 'c'])
    expect(pick(all, ['c', 'missing'], 2, today).map((entry) => entry.name)).toEqual(['c', 'a'])
  })

  test('lists public, original, described, non-archived repositories ranked by score', async () => {
    const snapshot = await createGithub({ ...base, fetch: fakeFetch([]) }).get()
    expect(snapshot?.repos.map((entry) => entry.name)).toEqual(['alpha', 'beta', 'old'])
    expect(snapshot?.total).toBe(41)
    expect(snapshot?.repos[0]).toMatchObject({ stars: 1234, commits: 57, lastCommit: '2026-11-20T10:00:00Z', description: 'About alpha' })
  })

  test('pinned repositories and the limit are honoured', async () => {
    const snapshot = await createGithub({ ...base, pinned: ['old'], limit: 2, fetch: fakeFetch([]) }).get()
    expect(snapshot?.repos.map((entry) => entry.name)).toEqual(['old', 'alpha'])
  })

  test('only asks GitHub for what it shows: the profile, the list, and one commit request per shown repository', async () => {
    const calls: string[] = []
    await createGithub({ ...base, limit: 2, fetch: fakeFetch(calls) }).get()
    expect(calls).toHaveLength(4)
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
    expect(english.items[0]?.stars).toBe('1,234')
    expect(english.items[0]?.updated).toContain('2026')
    expect(french.items[0]?.updated).not.toBe(english.items[0]?.updated)
  })
})