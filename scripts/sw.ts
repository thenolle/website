import { join } from 'node:path'

export async function buildServiceWorker(root: string, outdir: string = join(root, 'public')): Promise<void> {
  const result = await Bun.build({
    entrypoints: [join(root, 'src', 'sw', 'sw.ts')],
    outdir,
    naming: 'sw.js',
    target: 'browser',
    format: 'iife',
    minify: true,
    define: { __BUILD__: JSON.stringify(Date.now().toString(36)) }
  })
  if (!result.success) throw new Error(result.logs.map((log) => String(log)).join('\n'))
}

if (import.meta.main) {
  await buildServiceWorker(join(import.meta.dir, '..'))
  console.log('public/sw.js')
}