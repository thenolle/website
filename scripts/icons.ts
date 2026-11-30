import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { renderCard } from '../src/brand/card.ts'
import { faviconIco, faviconSvg, iconStyles, renderIcon } from '../src/brand/icons.ts'
import { encodePng } from '../src/brand/png.ts'
import { locales } from '../src/i18n/locales.ts'

const pub = join(import.meta.dir, '..', 'public')
await mkdir(join(pub, 'icons'), { recursive: true })
await mkdir(join(pub, 'og'), { recursive: true })

async function write(path: string, bytes: Uint8Array | string): Promise<void> {
  await writeFile(join(pub, path), bytes)
  console.log(`public/${path}`)
}

for (const style of iconStyles) await write(`icons/${style.name}`, encodePng(renderIcon(style)))
await write('favicon.svg', faviconSvg())
await write('favicon.ico', faviconIco())
for (const locale of locales) await write(`og/${locale}.png`, encodePng(renderCard(locale)))