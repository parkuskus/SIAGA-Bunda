import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const server = await createServer({
  cacheDir: 'node_modules/.vite-test-perawatan-bayi',
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
})
try {
  const { default: Screen } = await server.ssrLoadModule('/src/features/edukasi/PerawatanBayiScreen.tsx')
  const html = renderToStaticMarkup(createElement(Screen, { onBack() {} }))
  assert.match(html, /Panduan Perawatan Bayi Baru Lahir/)
  assert.match(html, /Mengapa Perawatan Awal Bayi Baru Lahir/)
  assert.match(html, /Cuci tangan dengan sabun dan air mengalir/)
  assert.match(html, /Panduan Perawatan Harian Bayi Baru Lahir/)
  assert.match(html, /Hal yang Perlu Dihindari Saat Merawat Bayi/)
  for (const text of ['28 hari', '2–3 jam', '8–12 kali', '6 jam', 'telentang', 'kasur yang datar', 'selimut longgar', 'tanpa indikasi medis']) {
    assert.ok(html.includes(text), `Missing PDF content: ${text}`)
  }
  const images = [...html.matchAll(/src="(\/s-06\/s-06i\/[^"]+\.webp)"/g)].map((m) => m[1])
  assert.equal(images.length, 10)
  assert.equal(images[0], '/s-06/s-06i/1-asi-eksklusif-background.webp')
  assert.equal(images[1], '/s-06/s-06i/hero.webp')
  assert.deepEqual(images.slice(2).map((src) => Number(src.split('/').at(-1)[0])), [2, 3, 4, 5, 6, 7, 8, 9])
  for (const src of images) assert.ok(existsSync(`public${src}`), `Missing asset ${src}`)
  assert.match(html, /Kembali ke Edukasi<\/button>/)
  assert.match(html, /Hal yang Perlu Dihindari Saat Merawat Bayi[\s\S]*<section aria-label="Pesan penutup" class="[^"]*bg-\[#EAF4F0\][^"]*">[\s\S]*Pesan untuk Bunda[\s\S]*Merawat bayi baru lahir membutuhkan kesabaran dan kasih sayang\.[\s\S]*Jangan ragu untuk meminta dukungan pasangan dan berkonsultasi dengan bidan pada jadwal kunjungan neonatal\.[\s\S]*<\/section>[\s\S]*Kembali ke Edukasi<\/button>/)
  assert.doesNotMatch(html, /Sumber materi dari Materi Tambahan\.pdf/)
} finally {
  await server.close()
}
