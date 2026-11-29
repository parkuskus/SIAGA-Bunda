import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const server = await createServer({
  cacheDir: 'node_modules/.vite-test-education-extra',
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
})
try {
  const { default: Menu } = await server.ssrLoadModule('/src/features/edukasi/EdukasiMenuScreen.tsx')
  const html = renderToStaticMarkup(createElement(Menu, {
    onOpenFertilisasi() {}, onOpenJanin() {}, onOpenPlasenta() {}, onOpenFisiologi() {},
    onOpenBahaya() {}, onOpenPsikologi() {}, onOpenImd() {}, onOpenPersalinan() {},
    onOpenTipsKehamilan() {}, onOpenPerawatanBayi() {},
  }))
  assert.match(html, /Materi kehamilan[\s\S]*Tips Kehamilan Sehat/)
  assert.match(html, /Materi kehamilan[\s\S]*Tips Kehamilan Sehat[\s\S]*Perawatan Bayi Baru Lahir/)
  assert.doesNotMatch(html, /Materi bayi baru lahir/)
  assert.equal([...html.matchAll(/class="grid grid-cols-2 gap-3"/g)].length, 1, 'all topics share one grid')
  assert.match(html, /\/s-06\/s-06j\/thumbnail\.webp/)
  assert.match(html, /\/s-06\/s-06i\/thumbnail\.webp/)
  const source = readFileSync('src/features/edukasi/EdukasiPage.tsx', 'utf8')
  assert.match(source, /screen === "s06i"[\s\S]*<PerawatanBayiScreen onBack=\{\(\) => setScreen\("menu"\)\}/)
  assert.match(source, /screen === "s06j"[\s\S]*<TipsKehamilanScreen onBack=\{\(\) => setScreen\("menu"\)\}/)
} finally {
  await server.close()
}
