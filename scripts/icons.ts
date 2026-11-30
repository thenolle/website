import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { renderCard } from '../src/brand/card.ts'
import { brandFingerprint } from '../src/brand/fingerprint.ts'
import { faviconIco, faviconSvg, iconStyles, renderHero, renderIcon } from '../src/brand/icons.ts'
import { encodePng } from '../src/brand/png.ts'
import { locales } from '../src/i18n/locales.ts'
import { sectionIds } from '../src/seo/sections.ts'

const pub = join(import.meta.dir, '..', 'public')
await mkdir(join(pub, 'icons'), { recursive: true })
await mkdir(join(pub, 'og'), { recursive: true })

async function write(path: string, bytes: Uint8Array | string): Promise<void> {
  await writeFile(join(pub, path), bytes)
  console.log(`public/${path}`)
}

console.log('Rendering the 3D television. This takes a few seconds.')
const hero = renderHero()
for (const style of iconStyles) await write(`icons/${style.name}`, encodePng(renderIcon(style, hero)))
await write('favicon.svg', faviconSvg())
await write('favicon.ico', faviconIco(hero))

for (const locale of locales) {
  await write(`og/${locale}.png`, encodePng(renderCard(locale)))
  for (const section of sectionIds) await write(`og/${locale}-${section}.png`, encodePng(renderCard(locale, section)))
}

await write('icons/source.json', `${JSON.stringify({ source: await brandFingerprint() }, null, 2)}\n`)