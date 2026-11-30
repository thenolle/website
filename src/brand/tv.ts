export const frameColor = '#7A7180'
export const baseColor = '#5A535B'
export const nollyBackground = '#17131B'

const bars: readonly (readonly string[])[] = [
  ['#F8A9B8', '#F9B1BD', '#F9B5C0', '#F8C0CB', '#F7CDD6'],
  ['#F8C5A8', '#F8C5A8', '#FFFFFF', '#FFFFFF', '#F7CDB0'],
  ['#F8EAB6', '#F8EAB8', '#F8EDC0', '#F8EEC4', '#F8F0CC'],
  ['#C4F4BB', '#C8F5C0', '#D0F6CA', '#D4F7D0', '#D8F7D4'],
  ['#C3F2F7', '#C6F3F8', '#FFFFFF', '#FFFFFF', '#D8F8F8'],
  ['#ECC2F8', '#EEC9F8', '#F0D1F8', '#F0D6F8', '#F0DAF8']
]

const nollyPixels: readonly (readonly string[])[] = [
  ['#F8B1C4', '#F5AFB7', '#FFBFAF', '#F6C3A0', '#FFE9B6', '#E9F1B5', '#CFF7BA', '#C1F6C9', '#C8F8EA', '#D7EEFB', '#E2CEF5', '#F2C7FA'],
  ['#F8B1C4', '#F3B0B7', '#FFC0B1', '#F4C3A2', '#FFE9B8', '#E9F0B7', '#CFF7BC', '#C2F5C9', '#C9F7E8', '#D9EDFB', '#E2CFF3', '#F2C7FA'],
  ['#F7B2C2', '#F0B1B9', '#F9C2B7', '#EEC5AA', '#FEEABD', '#EAF1BA', '#D2F7BF', '#C5F5CA', '#CEF5E8', '#DCECF9', '#E5CFF2', '#F1CAF9'],
  ['#F5B3C2', '#EDB2BB', '#F3C4BF', '#E8C7B0', '#FBEBC1', '#EAF1BC', '#D4F5C1', '#C8F3CC', '#D3F3E6', '#DFEBF5', '#E6D1F1', '#F2CCF6'],
  ['#FCBCC8', '#F2BCC5', '#FFF3F4', '#FFF5E6', '#F9EDC6', '#ECF1C0', '#D5F6C4', '#CDF3CD', '#ECFFF7', '#F9FEFF', '#E7D3EE', '#F3D0F5'],
  ['#FABDC8', '#EEBDC7', '#FFF6FA', '#FFF7EE', '#F9EECB', '#EDF2C3', '#D8F6C7', '#CFF3CE', '#F0FFF5', '#FCFDFF', '#EAD4EB', '#F3D2F4'],
  ['#F8BEC6', '#EBBFC7', '#FFF7FF', '#FFF9F4', '#F8F0D0', '#F0F2C6', '#DCF7CC', '#D4F2D1', '#F4FFF3', '#FFFCFF', '#EBD6EA', '#F3D5F4'],
  ['#F5C0C6', '#EAC0C5', '#FFF6FA', '#FFF8EE', '#F9EECD', '#F0F2C6', '#DCF7CC', '#D4F2D3', '#F2FFF7', '#FEFDFF', '#EAD6EA', '#F3D6F2'],
  ['#FED0D6', '#FACFD0', '#F4CFC4', '#EDD0BA', '#FCEEC7', '#F0F2C6', '#DDF8CF', '#D9FBDD', '#DCF6F0', '#E4EEF8', '#F1E2F7', '#F3D8F3'],
  ['#FBD1D6', '#FACFCE', '#F8CEBC', '#F3CFB0', '#FEEBC4', '#F0F2C6', '#DDF8CF', '#D7FCDF', '#D9F7F4', '#E1EFFC', '#EFE2F9', '#F4D9F4'],
  ['#FCD2DA', '#FCD1CF', '#F7CDBB', '#F3CFB0', '#FEEBC4', '#F0F2C6', '#DEF9D0', '#D7FBE1', '#D9F7F4', '#E1EFFC', '#EFE2F9', '#F5DAF6'],
  ['#FCD2DA', '#FDD2D0', '#F6CBBA', '#F2CEAF', '#FEEBC4', '#F1F1C8', '#E0F8D2', '#D7FBE1', '#D9F7F4', '#E1EFFC', '#EFE2F9', '#F5DAF6']
]

export function tvCells(): string[][] {
  return nollyPixels.map((row) => [...row])
}

export const iconSize = 8

export function iconSprite(): (string | undefined)[][] {
  const last = iconSize - 1
  return Array.from({ length: iconSize }, (_, row) =>
    Array.from({ length: iconSize }, (_, column): string | undefined => {
      if ((row === 0 || row === last) && (column === 0 || column === last)) return undefined
      if (row === last) return baseColor
      const bar = bars[column - 1]
      if (row === 0 || row === 6 || bar === undefined) return frameColor
      return bar[row - 1] ?? frameColor
    })
  )
}

export function isIconScreen(row: number, column: number): boolean {
  return row >= 1 && row <= 5 && column >= 1 && column <= 6
}

export function fit(width: number, height: number, padding: number, cells = iconSize): { unit: number; left: number; top: number } {
  const unit = Math.max(1, Math.floor((Math.min(width, height) * (1 - 2 * padding)) / cells))
  return { unit, left: Math.floor((width - unit * cells) / 2), top: Math.floor((height - unit * cells) / 2) }
}