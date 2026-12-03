import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const server = await createServer({
  cacheDir: 'node_modules/.vite-test-titi-feedback',
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
})

try {
  await test('red screening results keep safe findings outside the danger list', async () => {
    const { default: ResultScreen } = await server.ssrLoadModule('/src/features/skrining/components/SkriningResultScreen.tsx')
    const html = renderToStaticMarkup(createElement(ResultScreen, {
      tipeLabel: 'Preeklamsia', warna: 'MERAH', kategori: 'MERAH',
      faktorRisiko: ['TD krisis'], faktorAman: ['Protein urine negatif'],
      rekomendasi: ['Segera periksa'], urgensiLabel: 'Segera ke IGD',
      waktuISO: '2026-12-03T00:00:00.000Z',
      onOpenChat() {}, onUlangi() {}, onBeranda() {}, onDaftarSkrining() {}, onBagikan() {},
    }))
    const danger = html.indexOf('Tanda bahaya ditemukan')
    const safe = html.indexOf('Protein urine negatif')
    assert.ok(danger >= 0 && safe > danger)
    assert.ok(html.slice(danger, safe).includes('TD krisis'))
    assert.match(html.slice(danger, safe), /<\/section>/)
  })
  await test('postpartum psychology education offers the EPDS screening', async () => {
    const { default: EdukasiPage } = await server.ssrLoadModule('/src/features/edukasi/EdukasiPage.tsx')
    const html = renderToStaticMarkup(createElement(EdukasiPage, {
      isPostpartum: true, initialTopic: 'psikologi',
      onOpenSkriningMental() {}, onTopicConsumed() {}, onScreenConsumed() {},
    }))
    assert.match(html, /<button[^>]*>Isi skrining suasana hati EPDS<\/button>/)
  })
  await test('opening mental screening from home selects the EPDS form instead of reminders', async () => {
    const { openMentalScreen } = await server.ssrLoadModule('/src/features/skrining/openMentalScreen.ts')
    const navigation = []
    openMentalScreen((tab) => navigation.push(tab), (open) => navigation.push(open))
    assert.deepEqual(navigation, [true, 'skrining'])
  })
  await test('fetal development greets the mother using the actual week and fruit', async () => {
    const { default: FetalDevelopmentCard } = await server.ssrLoadModule('/src/features/beranda/components/FetalDevelopmentCard.tsx')
    const html = renderToStaticMarkup(createElement(FetalDevelopmentCard, {
      gestationalWeek: 34, onOpenEducation() {}, onOpenProfile() {},
    }))
    assert.match(html, /Hebat Bunda, sudah memasuki minggu ke-34 dan si kecil kini sudah sebesar melon/)
    const missing = renderToStaticMarkup(createElement(FetalDevelopmentCard, {
      gestationalWeek: null, onOpenEducation() {}, onOpenProfile() {},
    }))
    assert.doesNotMatch(missing, /Hebat Bunda/)
  })
  await test('trimester badge stays beside the fetal-development label on one line', async () => {
    const { default: FetalDevelopmentCard } = await server.ssrLoadModule('/src/features/beranda/components/FetalDevelopmentCard.tsx')
    const html = renderToStaticMarkup(createElement(FetalDevelopmentCard, {
      gestationalWeek: 13, onOpenEducation() {}, onOpenProfile() {},
    }))
    assert.match(html, /PERKEMBANGAN JANIN<\/p><span[^>]*whitespace-nowrap[^>]*>Trimester 1<\/span><\/div><h2[^>]*>Usia kehamilan 13 minggu<\/h2>/)
  })
  await test('birth plan progress counts the same 25 items for home and detail', async () => {
    const { hitungProgress } = await server.ssrLoadModule('/src/features/beranda/birthPlanUtils.ts')
    const { rencanaKosong } = await server.ssrLoadModule('/src/features/beranda/birthPlanService.ts')
    const empty = rencanaKosong('demo-test')
    assert.deepEqual(hitungProgress(empty), { complete: 0, percent: 0, checklistComplete: 0, signsComplete: 0 })
    assert.equal(hitungProgress({ ...empty, penolong: 'Bidan' }).percent, 4)
  })
  await test('blood pressure warning uses the agreed wording without changing other hints', async () => {
    const { default: ReferenceHint } = await server.ssrLoadModule('/src/features/skrining/components/ReferenceHint.tsx')
    const pressure = renderToStaticMarkup(createElement(ReferenceHint, { text: 'Di bawah 140 mmHg', warning: true, warningLabel: 'Di luar batas normal' }))
    assert.match(pressure, /Di luar batas normal\. Nilai tetap dapat disimpan/)
    const other = renderToStaticMarkup(createElement(ReferenceHint, { text: '36,5–37,5 °C', warning: true }))
    assert.match(other, /Di luar rentang acuan/)
  })
  await test('EPDS drafts do not reuse pregnancy answers in postpartum mode', async () => {
    const { latestScreeningDraft } = await server.ssrLoadModule('/src/features/skrining/screeningDraftUtils.ts')
    const rows = [
      { userId: 'u', tipe: 'epds', createdAt: '2026-11-01', detail: { answers: [0], fase: 'nifas' } },
      { userId: 'u', tipe: 'epds', createdAt: '2026-12-01', detail: { answers: [2] } },
    ]
    assert.deepEqual(latestScreeningDraft(rows, 'u', 'epds', undefined, 'nifas'), { answers: [0], fase: 'nifas' })
    assert.deepEqual(latestScreeningDraft(rows, 'u', 'epds', undefined, 'hamil'), { answers: [2] })
  })
  await test('selecting no preeclampsia history clears other selections and vice versa', async () => {
    const { toggleRiwayat } = await server.ssrLoadModule('/src/features/skrining/ibu-hamil/preeklamsiaChoices.ts')
    assert.deepEqual(toggleRiwayat(['pe'], 'tidak'), ['tidak'])
    assert.deepEqual(toggleRiwayat(['tidak'], 'ginjal'), ['ginjal'])
    assert.deepEqual(toggleRiwayat(['tidak'], 'tidak'), [])
  })
  await test('legacy preeclampsia draft never invents a no-history answer', async () => {
    const { restoreRiwayat } = await server.ssrLoadModule('/src/features/skrining/ibu-hamil/preeklamsiaChoices.ts')
    assert.deepEqual(restoreRiwayat({ validasiKelengkapan: 1, riwayatPE: false }), [])
    assert.deepEqual(restoreRiwayat({ riwayatPilihan: ['tidak'] }), ['tidak'])
    assert.deepEqual(restoreRiwayat({ riwayatPE: true }), ['pe'])
  })
  await test('preeclampsia submission requires an explicit nonempty history selection', async () => {
    const { validatePreeklamsia } = await server.ssrLoadModule('/src/features/skrining/ibu-hamil/preeklamsiaForm.ts')
    const base = {
      userId: 'demo-test', sistolik: 120, diastolik: 80, ukMinggu: 20, usia: 25, imtPre: 22,
      jarakTahun: 2, proteinuria: false, riwayatPE: false, htKronik: false,
      ginjalKronik: false, diabetesMelitus: false, autoimun: false,
      riwayatKeluargaPE: false, kehamilanGanda: false, nullipara: false, faktorDitinjau: true,
    }
    assert.ok(validatePreeklamsia({ ...base, riwayatPilihan: [] }).riwayatPilihan)
    assert.ok(validatePreeklamsia({ ...base, riwayatPilihan: ['tidak', 'pe'] }).riwayatPilihan)
    assert.equal(validatePreeklamsia({ ...base, riwayatPilihan: ['tidak'] }).riwayatPilihan, undefined)
  })
  await test('chatbot identity is displayed as KIRA', async () => {
    const { NAMA, TYPING } = await server.ssrLoadModule('/src/features/chatbot/personality.ts')
    assert.equal(NAMA, 'KIRA')
    assert.match(TYPING, /^KIRA /)
    const { default: ResultScreen } = await server.ssrLoadModule('/src/features/skrining/components/SkriningResultScreen.tsx')
    const html = renderToStaticMarkup(createElement(ResultScreen, {
      tipeLabel: 'Preeklamsia', warna: 'HIJAU', kategori: 'HIJAU',
      faktorRisiko: [], rekomendasi: [], urgensiLabel: 'Pantau',
      waktuISO: '2026-12-03T00:00:00.000Z',
      onOpenChat() {}, onUlangi() {}, onBeranda() {}, onDaftarSkrining() {}, onBagikan() {},
    }))
    assert.match(html, /Tanya KIRA tentang hasil ini/)
  })
} finally {
  await server.close()
}
