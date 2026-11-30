export interface RateRule {
  readonly limit: number
  readonly windowMs: number
}

export function limiter(rule: RateRule, now: () => number): (key: string) => boolean {
  const hits = new Map<string, number[]>()
  return (key) => {
    const time = now()
    const recent = (hits.get(key) ?? []).filter((hit) => time - hit < rule.windowMs)
    if (recent.length >= rule.limit) {
      hits.set(key, recent)
      return false
    }
    recent.push(time)
    hits.set(key, recent)
    if (hits.size > 2000) {
      for (const [other, times] of hits) if (times.every((hit) => time - hit >= rule.windowMs)) hits.delete(other)
    }
    return true
  }
}

export function visitor(request: Request): string {
  const last = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
  return last === undefined || last === '' ? 'local' : last
}