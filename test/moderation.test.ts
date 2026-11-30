import { describe, expect, test } from 'bun:test'
import { linksIn, moderate } from '../src/server/moderation.ts'
import { rot13 } from '../src/server/words.ts'
import { leadingZeroBits } from '../src/shared/pow.ts'

const reason = (message: string, reply = '', name = ''): string => {
  const verdict = moderate({ name, reply, message })
  return verdict.ok ? 'ok' : verdict.reason
}

const rude = rot13('shpx')
const french = rot13('zreqr')

describe('moderation: language', () => {
  test('blocks plain, decorated and disguised profanity', () => {
    for (const message of [
      `what the ${rude} is this`,
      `${rude}ing great`,
      `${rude}kkk`,
      rude.split('').join(' '),
      `${rude.slice(0, 1)}*${rude.slice(2)} you`,
      `Putain de bug, ça ne marche pas`,
      `${french.replace('e', '3')} alors`,
      `m${'е'}rde alors`,
      `ok ${rot13('jnaxre')}`
    ]) {
      expect(reason(message)).toBe('language')
    }
  })

  test('blocks slurs and threats in both languages', () => {
    for (const message of [`you ${rot13('snttbg')}`, 'just kill yourself', 'kys', 'je vais te tuer', 'tue-toi', 'send nudes']) {
      expect(reason(message)).toBe('language')
    }
  })

  test('checks the name and reply fields too', () => {
    expect(reason('Hello, a normal message here.', '', rude)).toBe('language')
    expect(reason('Hello, a normal message here.', rude)).toBe('language')
  })

  test('does not block innocent words', () => {
    for (const message of [
      'class assassin passionate scunthorpe',
      'pros and cons of Niger and Nigeria',
      'I love shiitake mushrooms and a Wankel engine',
      'je suis à Puteaux, une salopette bleue',
      "technique niquel d'accord",
      'p.s. i.e. e.g. a.m. t.b.d.',
      'Hi! I saw your gambrel repo, could we collaborate on a Minecraft plugin?',
      'Bonjour, j’aimerais discuter d’un projet de plugin Minecraft avec vous.'
    ]) {
      expect(reason(message)).toBe('ok')
    }
  })
})

describe('moderation: personal data', () => {
  test('blocks emails, phones, cards, addresses, IPs and secrets', () => {
    for (const message of [
      'write me at ada@example.com please',
      'write me at ada (at) example (dot) com',
      'call 06 12 34 56 78 tomorrow',
      'call +33 6 12 34 56 78',
      'my card 4111 1111 1111 1111',
      'server 192.168.1.20 is down',
      'she lives at 12 rue de la Paix',
      'he lives at 12 Main Street',
      'FR76 3000 6000 0112 3456 7890 189',
      'ghp_abcdefghijklmnopqrstuvwxyz0123456789',
      '48.85661, 2.35222',
      'I will dox him, here is his address',
      'sa vraie identité est connue'
    ]) {
      expect(reason(message)).toBe('personal')
    }
  })

  test('allows the sender own contact in the reply field only', () => {
    expect(reason('Hello, I would like to talk about a project.', 'ada@example.com')).toBe('ok')
    expect(reason('Hello, I would like to talk about a project.', '4111 1111 1111 1111')).toBe('personal')
    expect(reason('Reach me at ada@example.com about the project.')).toBe('personal')
  })

  test('does not block ordinary numbers', () => {
    for (const message of ['order 4111 1111 1111 1112 is fine', '2019-2024 2025', 'I worked on 3 projects in 2024 with 12 people.']) {
      expect(reason(message)).toBe('ok')
    }
  })
})

describe('moderation: spam', () => {
  test('blocks link floods, shorteners, promotion and noise', () => {
    for (const message of [
      'see github.com/a and gitlab.com/b',
      'visit bit.ly/abc123 now',
      'join discord.gg/abcdef today',
      'Best casino bonus, click here',
      'aaaaaaaaaaaaaaaa hello there',
      'buy buy buy buy buy buy buy buy buy buy buy buy buy',
      '!!!!!!!!!!!!!! hello hello hello',
      'I OFFER SOMETHING WONDERFUL TO ALL OF YOU TODAY HURRY'
    ]) {
      expect(reason(message)).toBe('spam')
    }
  })

  test('allows one ordinary link and everyday text', () => {
    expect(reason('Check https://github.com/thenolle/gambrel for the repo')).toBe('ok')
    expect(reason('I use node.js and next.js, see the README.md for details.')).toBe('ok')
    expect(linksIn('see github.com/a and github.com/a')).toHaveLength(1)
  })
})

describe('proof of work', () => {
  test('counts leading zero bits', () => {
    expect(leadingZeroBits(Uint8Array.of(0xff))).toBe(0)
    expect(leadingZeroBits(Uint8Array.of(0x0f))).toBe(4)
    expect(leadingZeroBits(Uint8Array.of(0, 0x0f))).toBe(12)
    expect(leadingZeroBits(Uint8Array.of(0, 0, 0))).toBe(24)
  })
})