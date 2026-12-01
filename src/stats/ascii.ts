export interface BarOptions {
  readonly rows: number
  readonly progress: number
  readonly cursor: number | undefined
}

export const columnWidth = (count: number): number => (count <= 13 ? 4 : count <= 26 ? 2 : 1)

export function bars(values: readonly number[], options: BarOptions): string {
  const width = columnWidth(values.length)
  const max = Math.max(1, ...values)
  const lines: string[] = []
  for (let row = options.rows - 1; row >= 0; row -= 1) {
    let line = ''
    values.forEach((value, index) => {
      const level = (value / max) * options.rows * options.progress
      const marked = index === options.cursor
      const cell = level >= row + 1 ? (marked ? '@' : '#') : level >= row + 0.5 ? (marked ? '|' : '+') : marked ? '|' : ' '
      line += width === 1 ? cell : cell.repeat(width - 1) + ' '
    })
    lines.push(line.trimEnd())
  }
  lines.push('-'.repeat(values.length * width))
  return lines.join('\n')
}

const track = 24

export function languageBars(languages: readonly { name: string; percent: number }[], progress: number, selected: number | undefined): string {
  const label = Math.max(1, ...languages.map((language) => language.name.length))
  return languages.map((language, index) => {
    const filled = Math.round((language.percent / 100) * track * progress)
    const marker = index === selected ? '>' : ' '
    return `${marker} ${language.name.padEnd(label)} [${'#'.repeat(filled)}${'.'.repeat(track - filled)}] ${String(Math.round(language.percent)).padStart(3)}%`
  }).join('\n')
}