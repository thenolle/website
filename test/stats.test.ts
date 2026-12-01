import { describe, expect, test } from 'bun:test'
import { bars, columnWidth, languageBars } from '../src/stats/ascii.ts'
import { relativeTime } from '../src/stats/relative.ts'

describe('ascii charts', () => {
  test('columns get wider when there are fewer weeks', () => {
    expect([columnWidth(52), columnWidth(26), columnWidth(12)]).toEqual([1, 2, 4])
  })

  test('draws full, half and empty cells and an axis', () => {
    const lines = bars([0, 2, 4], { rows: 4, progress: 1, cursor: undefined }).split('\n')
    expect(lines).toHaveLength(5)
    expect(lines[0]).toBe('        ###')
    expect(lines[4]).toBe('-'.repeat(12))
    expect(lines[3]).toBe('    ### ###')
  })

  test('bars grow with progress and start empty', () => {
    const empty = bars([1, 2, 3], { rows: 4, progress: 0, cursor: undefined })
    expect(empty).not.toMatch(/[#+]/)
    const half = bars([4, 4, 4], { rows: 4, progress: 0.5, cursor: undefined }).split('\n')
    expect(half[0]).toBe('')
    expect(half[2]).toContain('#')
  })

  test('the cursor week is marked', () => {
    const lines = bars([0, 2, 4], { rows: 4, progress: 1, cursor: 2 }).split('\n')
    expect(lines[0]).toBe('        @@@')
    expect(lines[0]).not.toContain('#')
    const guide = bars([4, 0, 4], { rows: 4, progress: 1, cursor: 1 }).split('\n')
    expect(guide[0]).toContain('|')
  })

  test('language bars fill in proportion and mark the selection', () => {
    const languages = [{ name: 'TypeScript', percent: 75 }, { name: 'Shell', percent: 25 }]
    const lines = languageBars(languages, 1, 1).split('\n')
    expect(lines[0]).toContain(`[${'#'.repeat(18)}${'.'.repeat(6)}]  75%`)
    expect(lines[1]).toContain(`[${'#'.repeat(6)}${'.'.repeat(18)}]  25%`)
    expect(lines[1]?.startsWith('>')).toBe(true)
    expect(languageBars(languages, 0, undefined)).not.toContain('#')
  })
})

describe('relative time', () => {
  const now = Date.parse('2026-11-30T12:00:00Z')

  test('reads naturally in both languages', () => {
    expect(relativeTime(now - 3 * 86_400_000, now, 'en')).toBe('3 days ago')
    expect(relativeTime(now - 3 * 86_400_000, now, 'fr')).toBe('il y a 3 jours')
    expect(relativeTime(now - 120_000, now, 'en')).toBe('2 minutes ago')
    expect(relativeTime(now, now, 'en')).toBe('now')
  })
})