import { build } from 'vite'
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'

const uri = (mime, file) => 'data:' + mime + ';base64,' + readFileSync(file).toString('base64')
const icons = {}
for (const entry of readdirSync('public/icons', { recursive: true })) {
  if (!entry.endsWith('.svg')) continue
  const pathname = '/icons/' + entry.replaceAll('\\', '/')
  icons[pathname] = uri('image/svg+xml', 'public' + pathname)
}

// Inline all SVGs & local fonts into standalone offline HTML files (Desktop + Mobile editions)
const { output } = await build({
  plugins: [
    {
      name: 'inline-artwork',
      enforce: 'pre',
      resolveId(id) {
        if (id === 'virtual:artwork') return '\0inline-artwork'
      },
      load(id) {
        if (id === '\0inline-artwork')
          return `import {createElement} from 'react';
        const icons=${JSON.stringify(icons)};
        export default function Art({src,...rest}){return createElement('img',{src:icons[src]||src,...rest})}`
      },
      transform(src, id) {
        if (id.endsWith('.tsx') && src.includes('<img')) {
          return "import LocalArtwork from 'virtual:artwork';\n" + src.replace(/<img\b/g, '<LocalArtwork')
        }
      },
    },
  ],
  build: {
    write: false,
    cssCodeSplit: false,
    modulePreload: false,
    chunkSizeWarningLimit: 5000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})

const js = output.find((o) => o.type === 'chunk' && o.isEntry).code.replace(/<\/script/gi, '<\\/script')
const style = output
  .find((o) => o.fileName.endsWith('.css'))
  .source.replace(
    /url\(["']?(\/fonts\/[^"')]+\.woff2)["']?\)/g,
    (_, url) => 'url(' + uri('font/woff2', 'public' + url) + ')'
  )
const licenses = [
  'LICENSES/FONT-ATTRIBUTION.md',
  'LICENSES/APL/english/ARPHICPL.TXT',
  'LICENSES/OFL-1.1.txt',
]
  .map((path) => readFileSync('public/fonts/' + path, 'utf8'))
  .join('\n')
  .replaceAll('--', '- -')

function makeHtml(title, defaultMode) {
  return `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title><link rel="icon" href="${icons['/icons/brand/favicon.svg']}">
<style>${style}</style>
<script>window.__ALLVAULT_DEFAULT_MODE__=${JSON.stringify(defaultMode)};</script>
</head><body><div id="root"></div>
<!--${licenses}-->
<script type="module">${js}</script></body></html>`
}

mkdirSync('portable', { recursive: true })
mkdirSync('public/downloads', { recursive: true })

writeFileSync('portable/万物藏.html', makeHtml('万物藏 · 随身版', 'desktop'))
writeFileSync('portable/万物藏-电脑版.html', makeHtml('万物藏 · 电脑版', 'desktop'))
writeFileSync('public/downloads/allvault-mobile-offline.html', makeHtml('万物藏 · 手机版', 'mobile'))
console.log('Generated portable desktop & mobile editions successfully.')
