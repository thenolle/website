import { describe, expect, test } from 'bun:test'
import { postcardSize, snapshotName } from '../src/ascii/snapshot.ts'

describe('snapshot', () => {
  test('file names are lowercase, unaccented and safe', () => {
    expect(snapshotName('03', 'Test card')).toBe('nolly-tv-03-test-card.png')
    expect(snapshotName('01', 'Télé / Été !')).toBe('nolly-tv-01-tele-ete.png')
    expect(snapshotName('07', '')).toBe('nolly-tv-07.png')
  })

  test('the picture is scaled by a whole number towards 1200 px and framed by the card', () => {
    expect(postcardSize(700, 560)).toEqual({ scale: 2, pad: 70, foot: 126, width: 1540, height: 1316 })
    expect(postcardSize(2000, 1000).scale).toBe(1)
    expect(postcardSize(0, 0).scale).toBe(1200)
  })
})