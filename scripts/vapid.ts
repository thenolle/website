import { generateVapid, toBase64Url } from '../src/server/webpush.ts'

const site = new URL(process.env['SITE_URL'] ?? 'https://thenolle.com').origin
const vapid = await generateVapid(site)
const token = toBase64Url(crypto.getRandomValues(new Uint8Array(32)))

console.log(`VAPID_PUBLIC_KEY=${vapid.publicKey}`)
console.log(`VAPID_PRIVATE_KEY=${vapid.privateKey}`)
console.log(`VAPID_SUBJECT=${vapid.subject}`)
console.log(`PUSH_ADMIN_TOKEN=${token}`)