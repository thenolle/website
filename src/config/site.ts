export interface Links {
  readonly github: string
  readonly discord: string
}

export const links: Links = {
  github: 'https://github.com/thenolle',
  discord: 'https://discord.com/invite/JYDzHfgmrP'
}

export const repositories = {
  user: 'thenolle',
  pinned: [] as readonly string[],
  exclude: ['thenolle'] as readonly string[],
  limit: 12
}