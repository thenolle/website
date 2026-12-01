import { describe, expect, test } from 'bun:test'

const ignored = new Set(['NODE_ENV', 'GAMBREL_CLIENT_DIR', 'GAMBREL_PUBLIC_DIR', 'NOTIFY_URL'])

const provided = (name: string): boolean => name.startsWith('GITHUB_')

async function variables(): Promise<Set<string>> {
  const found = new Set<string>()
  for (const [cwd, pattern] of [['src', '**/*.ts'], ['scripts', '*.ts']] as const) {
    for await (const file of new Bun.Glob(pattern).scan({ cwd })) {
      const source = await Bun.file(`${cwd}/${file}`).text()
      for (const match of source.matchAll(/process\.env\['([A-Z_]+)'\]|read\('([A-Z_]+)'\)/g)) found.add(match[1] ?? match[2] ?? '')
    }
  }
  return found
}

describe('configuration', () => {
  test('.env.example lists every variable the code reads', async () => {
    const example = new Set((await Bun.file('.env.example').text()).split('\n').map((line) => line.split('=')[0]?.trim() ?? ''))
    for (const name of await variables()) if (!ignored.has(name) && !provided(name)) expect(example.has(name)).toBe(true)
  })

  test('server files and secrets stay out of the repository', async () => {
    const ignore = (await Bun.file('.gitignore').text()).split('\n').map((line) => line.trim())
    for (const entry of ['.env', '.data']) expect(ignore).toContain(entry)
    expect(ignore.some((entry) => ['deploy', 'deploy/', 'deploy.sh'].includes(entry))).toBe(true)
  })
})