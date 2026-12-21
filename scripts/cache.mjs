import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

// Use only core app resources (exclude downloadable installer bundles and promo video)
const urls = readdirSync('dist', { recursive: true })
  .map((path) => '/' + path.replaceAll('\\', '/'))
  .filter(
    (path) =>
      !path.startsWith('/downloads/') &&
      !path.startsWith('/video/') &&
      ((/\.(svg|woff2|js|css|webmanifest|html)$/.test(path) && path !== '/sw.js') ||
        path.endsWith('/app-icon.png'))
  )
  .sort()
const hash = createHash('sha256')
for (const url of urls) hash.update(url).update(readFileSync('dist' + url))
const worker = readFileSync('public/sw.js', 'utf8')
writeFileSync(
  'dist/sw.js',
  worker
    .replace('/* precache */[]', JSON.stringify(urls))
    .replace('preview', hash.digest('hex').slice(0, 14))
)
