import type { Section } from '../seo/sections.ts'
import { artFrom, type Art } from './scene.ts'

const palette: Readonly<Record<string, string>> = {
  '.': '#17131B',
  R: '#F2C4CF',
  W: '#F8EDE8',
  Y: '#F8EAB6',
  G: '#C4F4BB',
  B: '#C3F2F7',
  P: '#ECC2F8'
}

export const sectionSprites: Readonly<Record<Section, readonly string[]>> = {
  about: ['............', '...RRRRRR...', '..R......R..', '.R..W..W..R.', '.R..W..W..R.', '.R........R.', '.R.R....R.R.', '.R..RRRR..R.', '..R......R..', '...RRRRRR...', '............', '............'],
  stack: ['............', '...BBBBBB...', '..BWWWWWWB..', '..BBBBBBBB..', '...GGGGGG...', '..GWWWWWWG..', '..GGGGGGGG..', '...PPPPPP...', '..PWWWWWWP..', '..PPPPPPPP..', '............', '............'],
  stats: ['............', '............', '.........R..', '.......R.R..', '.......R.R.R', '...R...R.R.R', '...R.R.R.R.R', '.R.R.R.R.R.R', '.R.R.R.R.R.R', '.R.R.R.R.R.R', 'WWWWWWWWWWWW', '............'],
  journey: ['............', '.........RR.', '.........R..', '......YYYY..', '......YYYY..', '...GGGGGGG..', '...GGGGGGG..', '.BBBBBBBBB..', '.BBBBBBBBB..', '............', '............', '............'],
  method: ['....R..R....', '...RRRRRR...', '..RR....RR..', '.RR.WWWW.RR.', 'RR..W..W..RR', 'R...W..W...R', 'RR..WWWW..RR', '.RR......RR.', '..RR....RR..', '...RRRRRR...', '....R..R....', '............'],
  projects: ['............', '.YYYY.......', '.YWWYYYYYYY.', '.YWWWWWWWWY.', '.YWWWWWWWWY.', '.YWWWWWWWWY.', '.YWWWWWWWWY.', '.YWWWWWWWWY.', '.YYYYYYYYYY.', '............', '............', '............'],
  contact: ['............', '............', '.PPPPPPPPPP.', '.PWPPPPPPWP.', '.PPWPPPPWPP.', '.PPPWPPWPPP.', '.PPPPWWPPPP.', '.PPPPPPPPPP.', '.PPPPPPPPPP.', '.PPPPPPPPPP.', '............', '............']
}

export function sectionArt(section: Section): Art {
  return artFrom(sectionSprites[section].map((row) => [...row].map((key) => palette[key] ?? '#17131B')))
}