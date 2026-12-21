import { build } from 'vite'
import { rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs'

await build({
  build: {
    outDir: 'dist-android',
    emptyOutDir: true,
  },
})

// Strip website-only downloads, static preview screenshots, promo video, and web SW from native APK bundle
for (const rel of ['dist-android/downloads', 'dist-android/previews', 'dist-android/video', 'dist-android/sw.js']) {
  if (existsSync(rel)) {
    rmSync(rel, { recursive: true, force: true })
  }
}

// Force mobile app mode immediately on launch inside Capacitor WebView
const htmlPath = 'dist-android/index.html'
let html = readFileSync(htmlPath, 'utf8')
if (!html.includes('__ALLVAULT_DEFAULT_MODE__')) {
  html = html.replace(
    '</head>',
    '  <script>window.__ALLVAULT_DEFAULT_MODE__="mobile";</script>\n  </head>'
  )
  writeFileSync(htmlPath, html, 'utf8')
}

console.log('Prepared slim Android WebView bundle in dist-android/')
