import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const server = await createServer({
  cacheDir: 'node_modules/.vite-test-tips-kehamilan',
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
})
try {
  const { default: Screen } = await server.ssrLoadModule('/src/features/edukasi/TipsKehamilanScreen.tsx')
  const html = renderToStaticMarkup(createElement(Screen, { onBack() {} }))
  assert.match(html, /Tips Kehamilan Sehat/)
  assert.match(html, /Mengapa Menjaga Pola Hidup Sehat/)
  assert.match(html, /Pemeriksaan kehamilan secara rutin/)
  assert.match(html, /5 Pilar Utama Kehamilan Sehat/)
  assert.match(html, /Hal yang Perlu Dihindari Selama Kehamilan/)
  for (const text of ['5–6 porsi', '8–10 gelas', 'minimal 6 kali', 'trimester 1', '7–8 jam', 'asap rokok', 'obat-obatan', 'gula', 'kelelahan']) {
    assert.ok(html.includes(text), `Missing PDF content: ${text}`)
  }
  const images = [...html.matchAll(/src="(\/s-06\/s-06j\/[^"]+\.webp)"/g)].map((m) => m[1])
  assert.equal(images.length, 10, 'one hero and nine illustrated steps')
  assert.equal(images[0], '/s-06/s-06j/1-gizi-cairan-background.webp')
  assert.equal(images[1], '/s-06/s-06j/hero.webp')
  assert.deepEqual(images.slice(2).map((src) => Number(src.split('/').at(-1)[0])), [2, 3, 4, 5, 6, 7, 8, 9])
  for (const src of images) assert.ok(existsSync(`public${src}`), `Missing asset ${src}`)
  assert.match(html, /Kembali ke Edukasi<\/button>/)
  assert.match(html, /Hal yang Perlu Dihindari Selama Kehamilan[\s\S]*<section aria-label="Pesan penutup" class="[^"]*bg-\[#EAF4F0\][^"]*">[\s\S]*Pesan untuk Bunda[\s\S]*Kehamilan yang sehat dimulai dari perhatian kecil setiap hari\.[\s\S]*Jangan ragu untuk mencatat keluhan dan berkonsultasi dengan bidan di setiap tahap kehamilan Bunda\.[\s\S]*<\/section>[\s\S]*Kembali ke Edukasi<\/button>/)
  assert.doesNotMatch(html, /Sumber materi dari Materi Tambahan\.pdf/)
} finally {
  await server.close()
}
