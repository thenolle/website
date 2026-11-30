import { leadingZeroBits } from '../shared/pow.ts'

export interface ChallengeOptions {
  readonly secret: string
  readonly now: () => number
  readonly bits: number
  readonly minAge: number
  readonly maxAge: number
}

export type ProofResult = 'ok' | 'invalid' | 'early' | 'late' | 'used' | 'weak'

const encoder = new TextEncoder()
const base64Url = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let difference = 0
  for (let index = 0; index < a.length; index += 1) difference |= a.charCodeAt(index) ^ b.charCodeAt(index)
  return difference === 0
}

export function createChallenge(options: ChallengeOptions) {
  const key = crypto.subtle.importKey('raw', encoder.encode(options.secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const used = new Map<string, number>()

  async function sign(payload: string): Promise<string> {
    return base64Url(new Uint8Array(await crypto.subtle.sign('HMAC', await key, encoder.encode(payload))))
  }

  async function issue(): Promise<{ token: string; bits: number; wait: number }> {
    const payload = `${crypto.randomUUID()}.${options.now()}.${options.bits}`
    return { token: `${payload}.${await sign(payload)}`, bits: options.bits, wait: options.minAge }
  }

  async function verify(token: unknown, nonce: unknown): Promise<ProofResult> {
    if (typeof token !== 'string' || typeof nonce !== 'string' || token.length > 160 || !/^\d{1,12}$/.test(nonce)) return 'invalid'
    const parts = token.split('.')
    if (parts.length !== 4) return 'invalid'
    const [id = '', issued = '', bits = '', mac = ''] = parts
    if (!same(mac, await sign(`${id}.${issued}.${bits}`))) return 'invalid'
    const age = options.now() - Number(issued)
    if (age < options.minAge) return 'early'
    if (age > options.maxAge) return 'late'
    if (Number(bits) < options.bits) return 'weak'
    const time = options.now()
    for (const [other, until] of used) if (until <= time) used.delete(other)
    if (used.has(id)) return 'used'
    used.set(id, time + options.maxAge)
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(`${token}:${nonce}`)))
    if (leadingZeroBits(digest) < Number(bits)) {
      used.delete(id)
      return 'weak'
    }
    return 'ok'
  }

  return { issue, verify }
}