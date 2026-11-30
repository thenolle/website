export const channelIds = [
  'nolly',
  'trans',
  'nonbinary',
  'agender',
  'apogender',
  'aroace',
  'pride',
  'bi',
  'pan',
  'lesbian',
  'genderfluid',
  'ace',
  'aro',
  'genderqueer',
  'mc-creeper',
  'mc-surface',
  'mc-diamond',
  'mc-portal',
  'val-crosshair',
  'val-spike',
  'val-ace'
] as const

export type ChannelId = (typeof channelIds)[number]