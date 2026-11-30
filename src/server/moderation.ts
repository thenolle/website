import { allowedWords, encodedWords, rot13 } from './words.ts'

export type Reason = 'language' | 'personal' | 'spam'
export type Verdict = { readonly ok: true } | { readonly ok: false; readonly reason: Reason; readonly rule: string }
export interface Submission {
  readonly name: string
  readonly reply: string
  readonly message: string
}

const pass: Verdict = { ok: true }
const fail = (reason: Reason, rule: string): Verdict => ({ ok: false, reason, rule })

const lookalikes: Readonly<Record<string, string>> = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ѕ: 's', ј: 'j',
  ο: 'o', α: 'a', ν: 'v', ι: 'i', κ: 'k', ρ: 'p', τ: 't'
}
const leet: Readonly<Record<string, string>> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i', '|': 'i', '+': 't', '€': 'e' }

export function fold(value: string): string {
  let out = ''
  for (const character of value.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase()) out += lookalikes[character] ?? leet[character] ?? character
  return out
}

const spaced = (value: string): string => ` ${fold(value).replace(/[^a-z]+/g, ' ').trim()} `
const collapse = (value: string): string => value.replace(/(.)\1+/g, '$1')

const entries = encodedWords.map(rot13)
const exact = new Set(entries.filter((entry) => !entry.endsWith('*')))
const stems = entries.filter((entry) => entry.endsWith('*')).map((entry) => entry.slice(0, -1))
const maskCharacters = '*#%?_.-~^'

function listed(token: string): boolean {
  if (token.length < 2) return false
  for (const candidate of [token, collapse(token)]) {
    if (allowedWords.has(candidate)) continue
    if (exact.has(candidate) || stems.some((stem) => candidate.startsWith(stem))) return true
  }
  return false
}

function wordsOf(text: string): string[] {
  const out: string[] = []
  let run = ''
  const flush = (): void => {
    if (run.length >= 3) for (let start = 0; start <= run.length - 3; start += 1) out.push(run.slice(start))
    run = ''
  }
  for (const part of fold(text).split(/[^a-z]+/).filter((item) => item !== '')) {
    if (part.length === 1) {
      run += part
      continue
    }
    flush()
    out.push(part)
  }
  flush()
  return out
}

function masked(chunk: string): boolean {
  if (chunk.length < 3 || chunk.length > 24 || !/[a-z]/.test(chunk) || ![...chunk].some((character) => maskCharacters.includes(character))) return false
  return entries.some((entry) => {
    const prefix = entry.endsWith('*')
    const stem = prefix ? entry.slice(0, -1) : entry
    if (stem.length < 3 || chunk.length < stem.length || (!prefix && chunk.length !== stem.length)) return false
    let matched = 0
    for (let index = 0; index < stem.length; index += 1) {
      const character = chunk[index] ?? ''
      if (character === stem[index]) matched += 1
      else if (!maskCharacters.includes(character)) return false
    }
    return matched >= 2 && matched < stem.length
  })
}

const threats: readonly RegExp[] = [
  /\b(?:kill|hang|shoot|drown|off) (?:your ?self|ur ?self)\b/,
  /\bkys\b/,
  /\bgo (?:and )?(?:die|kill your ?self)\b/,
  /\bi (?:will|ll|am going to|m going to|am gonna|m gonna) (?:kill|find|hurt|rape|shoot|stab|murder)\b/,
  /\b(?:send|show) (?:me )?(?:nudes|noods)\b/,
  /\bje vais (?:te |vous )?(?:tuer|buter|violer|retrouver|defoncer)\b/,
  /\b(?:tue|suicide|pends|jette) (?:toi|vous)\b/,
  /\bva (?:te )?(?:faire (?:foutre|enculer)|crever|pendre)\b/,
  /\bsales? (?:arabes?|noirs?|juifs?|pd|trans)\b/
]

function profane(text: string): string | undefined {
  if (wordsOf(text).some(listed)) return 'word'
  const plain = text.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase()
  if (plain.split(/\s+/).some(masked)) return 'masked'
  const flat = spaced(text)
  if (threats.some((pattern) => pattern.test(flat))) return 'threat'
  return undefined
}

const doxxing: readonly RegExp[] = [
  /\bdox+(?:ed|ing|er|ers)?\b/,
  /\bswat(?:ting|ted)?\b/,
  /\b(?:home|house) address\b/,
  /\b(?:his|her|their) (?:address|phone number|real name)\b/,
  /\b(?:son|sa|ses) (?:adresse|numero|vrai nom|vraie identite)\b/,
  /\bleak(?:ed|ing)? (?:his|her|their|your|ton|ta)\b/
]

const email = /[\w.+-]+\s*(?:@|\(at\)|\[at\])\s*[\w-]+(?:\s*(?:\.|\(dot\)|\[dot\])\s*[\w-]+)+/i
const phone = /(?:\+|00)?\d[\d\s().-]{7,}\d/g
const years = /^(?:(?:19|20)\d{2}\D+)+(?:19|20)\d{2}$/
const ipv4 = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g
const ipv6 = /\b(?:[a-f0-9]{1,4}:){3,7}[a-f0-9]{1,4}\b/i
const iban = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/
const nir = /\b[12]\s?\d{2}\s?(?:0[1-9]|1[0-2])\s?\d{2}\s?\d{3}\s?\d{3}\s?\d{2}\b/
const ssn = /\b\d{3}-\d{2}-\d{4}\b/
const french = /\b\d{1,4}\s?(?:bis|ter)?[, ]+(?:rue|avenue|av\.?|boulevard|bd|chemin|impasse|all[ée]e|place|quai|route|street|st\.?|road|rd\.?|lane|ln|drive|dr\.?|ave\.?)(?=\s|,|\.|$)/i
const english = /\b\d{1,4}\s+[a-z]+(?:\s+[a-z]+)?\s+(?:street|st|road|rd|lane|ln|drive|dr|avenue|ave|boulevard|blvd)\b/i
const coordinates = /-?\d{1,3}\.\d{4,}\s*,\s*-?\d{1,3}\.\d{4,}/
const secrets: readonly RegExp[] = [
  /\b(?:ghp|gho|ghu|ghs|github_pat)_\w{20,}/,
  /\bsk-[A-Za-z0-9]{20,}/,
  /\bxox[bap]-[\w-]{10,}/,
  /discord(?:app)?\.com\/api\/webhooks/i,
  /[\w-]{24}\.[\w-]{6}\.[\w-]{27,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/
]

function luhn(digits: string): boolean {
  let sum = 0
  let double = false
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index])
    if (double) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    double = !double
  }
  return sum % 10 === 0
}

function personal(text: string, own: boolean): string | undefined {
  if (secrets.some((pattern) => pattern.test(text))) return 'secret'
  for (const match of text.matchAll(/\d(?:[ -]?\d){12,18}/g)) {
    const digits = match[0].replace(/\D/g, '')
    if (digits.length >= 13 && digits.length <= 19 && luhn(digits)) return 'card'
  }
  if (iban.test(text)) return 'iban'
  if (nir.test(text) || ssn.test(text)) return 'id'
  if (own) return undefined
  if (email.test(text)) return 'email'
  for (const match of text.matchAll(phone)) {
    const digits = match[0].replace(/\D/g, '')
    if (digits.length >= 9 && digits.length <= 15 && !years.test(match[0].trim())) return 'phone'
  }
  for (const match of text.matchAll(ipv4)) if (match[0].split('.').every((part) => Number(part) <= 255)) return 'ip'
  if (ipv6.test(text)) return 'ip'
  if (french.test(text) || english.test(text)) return 'address'
  if (coordinates.test(text)) return 'location'
  if (doxxing.some((pattern) => pattern.test(spaced(text)))) return 'doxxing'
  return undefined
}

const shorteners = /(?:^|[/.])(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|cutt\.ly|rb\.gy|ow\.ly|shorturl\.at|t\.me|wa\.me|telegram\.me|discord\.gg|discord(?:app)?\.com\/invite|linktr\.ee|lnkd\.in|grabify\.link|iplogger\.org)\b/i
const urlSource = '\\b(?:https?:\\/\\/|www\\.)[^\\s<>]+|\\b[a-z0-9][a-z0-9-]*(?:\\.[a-z0-9-]+)*\\.(?:com|net|org|io|dev|app|xyz|ru|cn|top|click|shop|site|online|link|biz|info|club|live|store|fun|icu|cc|tk|ml|ga|cf|gq|me|ly|gg|tv|co|fr|de|uk|us)(?:\\/[^\\s<>]*)?(?![\\w-])'
const promo: readonly RegExp[] = [
  /\b(?:free|claim) (?:nitro|robux|v ?bucks)\b/,
  /\bairdrop\b/,
  /\b(?:casino|viagra|cialis|escort|onlyfans)\b/,
  /\bseo (?:services?|expert|agency|audit)\b/,
  /\b(?:buy|get|cheap) (?:backlinks?|followers|likes|subscribers)\b/,
  /\bguest post\b/,
  /\bmake (?:money|\d+) (?:fast|online|daily|per day)\b/,
  /\bwork from home\b/,
  /\bclick (?:here|the link)\b/,
  /\bcrypto (?:giveaway|investment|signals?)\b/,
  /\bforex (?:trading|signals?)\b/,
  /\bguaranteed (?:rank|traffic|profit|returns?)\b/,
  /\b(?:exclusive|limited time) offer\b/,
  /\binvestment opportunity\b/,
  /\bpromo ?code\b/
]

export function linksIn(text: string): string[] {
  return [...new Set((text.match(new RegExp(urlSource, 'gi')) ?? []).map((url) => url.toLowerCase()))]
}

function junk(text: string): string | undefined {
  const found = linksIn(text)
  if (found.length > 1) return 'links'
  if (found.some((url) => shorteners.test(url))) return 'shortener'
  const flat = spaced(text)
  if (promo.some((pattern) => pattern.test(flat))) return 'promo'
  const compact = text.replace(/\s/g, '')
  const letters = (text.match(/\p{L}/gu) ?? []).length
  const alphanumeric = (text.match(/[\p{L}\p{N}]/gu) ?? []).length
  if (compact.length >= 10 && alphanumeric / compact.length < 0.5) return 'symbols'
  if (/(.)\1{9,}/u.test(text)) return 'repeat'
  if (letters >= 20 && (text.match(/\p{Lu}/gu) ?? []).length / letters > 0.7) return 'shouting'
  const words = text.split(/\s+/).filter((word) => word !== '')
  if (words.length >= 12 && new Set(words.map((word) => word.toLowerCase())).size / words.length < 0.35) return 'repetitive'
  if (words.some((word) => word.length > 45 && linksIn(word).length === 0)) return 'blob'
  if (/[!?]{6,}/.test(text)) return 'punctuation'
  if (text.split('\n').length > 20) return 'lines'
  if ((text.match(/\p{Extended_Pictographic}/gu) ?? []).length > 8) return 'emoji'
  return undefined
}

export function moderate(input: Submission): Verdict {
  const fields = [['name', input.name], ['reply', input.reply], ['message', input.message]] as const
  for (const [field, text] of fields) {
    const rule = profane(text)
    if (rule !== undefined) return fail('language', `${field}:${rule}`)
  }
  for (const [field, text] of fields) {
    const rule = personal(text, field === 'reply')
    if (rule !== undefined) return fail('personal', `${field}:${rule}`)
  }
  const rule = junk(input.message)
  if (rule !== undefined) return fail('spam', `message:${rule}`)
  if (linksIn(input.name).length > 0) return fail('spam', 'name:link')
  const links = linksIn(input.reply)
  if (links.length > 1 || links.some((url) => shorteners.test(url))) return fail('spam', 'reply:link')
  return pass
}