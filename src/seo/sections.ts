export const sectionIds = ['about', 'stack', 'journey', 'method', 'projects', 'stats', 'contact'] as const
export type Section = (typeof sectionIds)[number]

export function sectionFrom(value: string | null | undefined): Section | undefined {
  return sectionIds.find((id) => id === value)
}