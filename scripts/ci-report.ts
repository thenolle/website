import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

interface Result {
  readonly name: string
  readonly command: string
  readonly code: number
  readonly ms: number
  readonly output: string
}

const root = join(import.meta.dir, '..')
const out = join(root, 'ci-report')
const limit = 40_000
const ansi = /\u001b\[[0-9;]*[A-Za-z]/g

const steps: readonly (readonly [string, readonly string[]])[] = [
  ['generate', ['bun', 'run', 'generate']],
  ['typecheck', ['bunx', 'tsc', '-p', 'tsconfig.json']],
  ['test', ['bun', 'test']],
  ['build', ['bun', 'run', 'build']]
]

async function run(name: string, command: readonly string[]): Promise<Result> {
  const started = performance.now()
  const proc = Bun.spawn([...command], { cwd: root, stdout: 'pipe', stderr: 'pipe', env: process.env })
  const [stdout, stderr, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited])
  const full = `${stdout}${stderr}`.replace(ansi, '')
  const output = full.length > limit ? `[truncated]\n${full.slice(-limit)}` : full
  return { name, command: command.join(' '), code, ms: Math.round(performance.now() - started), output }
}

const results: Result[] = []
for (const [name, command] of steps) results.push(await run(name, command))

const sha = process.env['GITHUB_SHA'] ?? 'local'
const server = process.env['GITHUB_SERVER_URL']
const repo = process.env['GITHUB_REPOSITORY']
const runId = process.env['GITHUB_RUN_ID']
const link = server !== undefined && repo !== undefined && runId !== undefined ? `${server}/${repo}/actions/runs/${runId}` : 'n/a'
const passed = results.every((result) => result.code === 0)

const lines = [
  `# CI report: ${passed ? 'PASS' : 'FAIL'}`,
  '',
  `- commit: \`${sha}\``,
  `- ref: \`${process.env['GITHUB_REF_NAME'] ?? 'local'}\``,
  `- bun: \`${Bun.version}\``,
  `- run: ${link}`,
  '',
  '| step | result | exit | ms |',
  '| --- | --- | --- | --- |',
  ...results.map((result) => `| ${result.name} | ${result.code === 0 ? 'pass' : 'FAIL'} | ${result.code} | ${result.ms} |`),
  ''
]
for (const result of results.filter((entry) => entry.code !== 0)) {
  lines.push(`## ${result.name}`, '', `\`${result.command}\``, '', '```text', result.output.trimEnd(), '```', '')
}

await mkdir(out, { recursive: true })
await writeFile(join(out, 'report.md'), lines.join('\n'))
await writeFile(join(out, 'status.json'), JSON.stringify({ sha, passed, steps: results.map(({ name, code, ms }) => ({ name, code, ms })) }, null, 2))
for (const result of results) await writeFile(join(out, `${result.name}.log`), result.output)

console.log(lines.join('\n'))
process.exit(passed ? 0 : 1)