export interface Grid {
  readonly cols: number
  readonly rows: number
  readonly gw: number
  readonly gh: number
  readonly width: number
  readonly height: number
  readonly dpr: number
  readonly fontPx: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function gridFor(cssWidth: number, cssHeight: number, devicePixelRatio: number): Grid {
  const dpr = clamp(devicePixelRatio || 1, 1, 2)
  const fontCss = clamp(cssWidth / 52, 9, 15)
  const gw = Math.max(4, Math.round(fontCss * 0.6 * dpr))
  const gh = gw * 2
  const cols = clamp(Math.floor((cssWidth * dpr) / gw), 16, 160)
  const rows = clamp(Math.floor((cssHeight * dpr) / gh), 8, 120)
  return { cols, rows, gw, gh, width: cols * gw, height: rows * gh, dpr, fontPx: gw / 0.6 }
}