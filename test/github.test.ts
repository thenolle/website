import { describe, expect, test } from 'bun:test'
import { createGithub, lastPage, toView } from '../src/server/github.ts'

const link = '<https://api.github.com/repositories/1/commits?per_page=1&page=2>; rel="next", <https://api.github.com/repositories/1/commits?per_page=1&page=57>; rel="last"'

function fakeFetch(calls: string[]): typeof fetch {
  const handler = async (input: string | URL | Request): Promise<Response> => {
    const url = String(input)
    calls.push(url)
    if (url.endsWith('/users/nolly')) return Response.json({ public_repos: 41 })
    if (url.includes('/commits')) {
      return Response.json([{ commit: { committer: { date: '2026-11-20T10:00:00Z' } } }], { headers: { link } })
    }
    const name = url.split('/').pop() ?? ''
    if (name === 'hidden') return Response.json({ message: 'Not Found' }, { status: 404 })
    return Response.json({
      name,
      html_url: `https://github.com/nolly/${name}`,
      description: null,
      language: 'TypeScript',
      stargazers_count: 1234,
      forks_count: 2,
      pushed_at: '2026-11-21T10:00:00Z',
      private: false
    })
  }
  return handler as unknown as typeof fetch
}

const base = { user: 'nolly', featured: ['alpha', 'beta', 'hidden'], file: undefined, offline: false, ttl: 1000, timeout: 1000 }

describe('github', () => {
  test('reads the commit count from the Link header', () => {
    expect(lastPage(link)).toBe(57)
    expect(lastPage(null)).toBeUndefined()
    expect(lastPage('<https://api.github.com/x?page=1>; rel="prev"')).toBeUndefined()
  })

  test('collects public repositories, skips the ones that fail, and keeps the profile total', async () => {
    const calls: string[] = []
    const github = createGithub({ ...base, fetch: fakeFetch(calls) })
    const snapshot = await github.get()
    expect(snapshot?.total).toBe(41)
    expect(snapshot?.repos.map((repo) => repo.name)).toEqual(['alpha', 'beta'])
    expect(snapshot?.repos[0]).toMatchObject({ stars: 1234, forks: 2, commits: 57, lastCommit: '2026-11-20T10:00:00Z', description: '' })
  })

  test('serves from the cache until the ttl runs out', async () => {
    const calls: string[] = []
    let now = 0
    const github = createGithub({ ...base, fetch: fakeFetch(calls), now: () => now })
    await github.get()
    const first = calls.length
    now = 500
    await github.get()
    expect(calls.length).toBe(first)
    now = 2000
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