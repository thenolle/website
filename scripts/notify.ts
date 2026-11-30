const args = process.argv.slice(2)
const split = args.indexOf('--fr')
const main = split === -1 ? args : args.slice(0, split)
const french = split === -1 ? [] : args.slice(split + 1)
const [title, body, link = '/'] = main

if (title === undefined || body === undefined || (split !== -1 && french.length !== 2)) {
  console.error('Usage: bun run notify "Title" "Body" [/path] [--fr "Titre" "Corps"]')
  process.exit(1)
}

const token = process.env['PUSH_ADMIN_TOKEN']
if (token === undefined || token.length < 32) {
  console.error('PUSH_ADMIN_TOKEN is missing or shorter than 32 characters')
  process.exit(1)
}

const origin = new URL(process.env['SITE_URL'] ?? 'https://thenolle.com').origin
const endpoint = process.env['NOTIFY_URL'] ?? `${origin}/api/push/send`
const [frenchTitle, frenchBody] = french
const translations = frenchTitle !== undefined && frenchBody !== undefined ? { fr: { title: frenchTitle, body: frenchBody } } : undefined

const response = await fetch(endpoint, {
  method: 'POST',
  headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
  body: JSON.stringify({ title, body, url: link, ...(translations === undefined ? {} : { translations }) })
})
const result: unknown = await response.json().catch(() => null)
console.log(response.status, JSON.stringify(result))
process.exit(response.ok ? 0 : 1)