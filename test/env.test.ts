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
  test('the setup script is valid bash and never overwrites secrets', async () => {
    const check = Bun.spawn(['bash', '-n', 'deploy/setup.sh'], { stderr: 'pipe' })
    expect(await check.exited).toBe(0)
    const script = await Bun.file('deploy/setup.sh').text()
    expect(script).toContain('set -Eeuo pipefail')
    expect(script).toContain('ensure_env CONTACT_SECRET')
    expect(script).not.toMatch(/(?:VAPID_PRIVATE_KEY|PUSH_ADMIN_TOKEN|CONTACT_SECRET)=[0-9a-f]{16,}/)
  })

  test('.env.example lists every variable the code reads', async () => {
    const example = new Set((await Bun.file('.env.example').text()).split('\n').map((line) => line.split('=')[0]?.trim() ?? ''))
    for (const name of await variables()) if (!ignored.has(name) && !provided(name)) expect(example.has(name)).toBe(true)
  })

  test('the deploy files proxy correctly and hold no secrets', async () => {
    const apache = await Bun.file('deploy/apache/thenolle.com.conf').text()
    for (const directive of ['ProxyPreserveHost On', 'ProxyAddHeaders On', 'X-Forwarded-Proto', 'Strict-Transport-Security', 'ProxyPass / http://127.0.0.1:3000/']) {
      expect(apache).toContain(directive)
    }
    const service = await Bun.file('deploy/thenolle.service').text()
    expect(service).toContain('EnvironmentFile=/etc/thenolle.com.env')
    expect(service).toContain('NoNewPrivileges=true')
    expect(service).not.toMatch(/(?:VAPID|TOKEN|WEBHOOK)[A-Z_]*=/)
  })
})