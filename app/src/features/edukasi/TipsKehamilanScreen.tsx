import { Flower2 } from "lucide-react"
import EdukasiDetailHeader from "./EdukasiDetailHeader"

const anjuran = [
  { judul: "Penuhi Gizi Seimbang dan Cairan Tubuh", gambar: "1-gizi-cairan.webp", isi: "Konsumsi makanan bergizi beragam 5–6 porsi per hari (karbohidrat, protein hewani dan nabati, sayur, buah) serta minum air putih sekitar 8–10 gelas per hari." },
  { judul: "Rutin Minum Suplemen Sesuai Anjuran", gambar: "2-suplemen.webp", isi: "Konsumsi Tablet Tambah Darah (TTD) atau multivitamin kehamilan (asam folat dan kalsium) secara teratur sesuai petunjuk bidan atau dokter." },
  { judul: "Periksa Kehamilan Secara Teratur (ANC)", gambar: "3-periksa-kehamilan.webp", isi: "Lakukan pemeriksaan minimal 6 kali selama kehamilan (2 kali di trimester 1, 1 kali di trimester 2, dan 3 kali di trimester 3) serta catat hasilnya di Buku KIA." },
  { judul: "Tetap Aktif Bergerak dan Istirahat Cukup", gambar: "4-aktivitas-istirahat.webp", isi: "Lakukan aktivitas ringan seperti jalan pagi atau senam hamil bila memungkinkan, serta pastikan tidur cukup (7–8 jam malam hari dan istirahat siang)." },
  { judul: "Jaga Kebersihan Diri dan Kesehatan Mental", gambar: "5-kebersihan-mental.webp", isi: "Jaga kebersihan area kewanitaan, kelola stres dengan baik, dan libatkan pasangan atau keluarga untuk saling mendukung." },
]

const hindari = [
  { judul: "Hindari Asap Rokok dan Alkohol", gambar: "6-asap-rokok-alkohol.webp", isi: "Hindari paparan asap rokok (perokok aktif maupun pasif) serta minuman beralkohol." },
  { judul: "Hindari Obat Tanpa Anjuran", gambar: "7-obat-tanpa-anjuran.webp", isi: "Jangan mengonsumsi obat-obatan, jamu, atau suplemen di luar resep atau anjuran tenaga kesehatan." },
  { judul: "Batasi Gula, Garam, Lemak, dan Kafein", gambar: "8-gula-garam-kafein.webp", isi: "Batasi makanan dan minuman tinggi gula, garam, lemak jenuh, serta kafein berlebih." },
  { judul: "Hindari Aktivitas Terlalu Berat", gambar: "9-aktivitas-berat.webp", isi: "Hindari aktivitas fisik terlalu berat atau berisiko menyebabkan kelelahan dan cedera." },
]

export default function TipsKehamilanScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="-mx-4 -mt-5">
      <EdukasiDetailHeader nomor={10} label="Tips Kehamilan" judul="Tips Kehamilan Sehat" deskripsi="Menjaga kesehatan Bunda dan tumbuh kembang janin." teksBagikan="Baca Tips Kehamilan Sehat di SIAGA Bunda." onBack={onBack} />
      <main className="relative mx-4 rounded-t-[32px] bg-[#FFFCF6] px-5 pb-36 pt-5">
        <img src="/s-06/s-06j/hero.webp" alt="Bunda dan pasangan mempertimbangkan pola hidup sehat selama kehamilan" className="block h-auto w-full rounded-[20px]" />
        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-[#1D2B29]">Mengapa Menjaga Pola Hidup Sehat Saat Hamil Itu Penting?</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#33443F]">Selama masa kehamilan, tubuh Bunda mengalami berbagai perubahan untuk mendukung pertumbuhan dan perkembangan janin. Pola hidup sehat, pemenuhan gizi seimbang, serta pemeriksaan kehamilan yang teratur membantu mencegah risiko komplikasi dan memastikan si kecil tumbuh optimal.</p>
        </section>
        <aside className="mt-5 rounded-[20px] bg-[#EAF4F0] p-4 text-sm leading-relaxed text-[#33443F]">Pemeriksaan kehamilan secara rutin membantu memantau kondisi Bunda dan janin sejak dini sehingga setiap keluhan dapat ditangani dengan tepat.</aside>
        <section className="mt-8">
          <h2 className="text-lg font-extrabold text-[#1D2B29]">5 Pilar Utama Kehamilan Sehat</h2>
          <ol className="mt-4 space-y-4">
            {anjuran.map((item, index) => (
              <li key={item.gambar} className="overflow-hidden rounded-[20px] bg-white ring-1 ring-[#D9E7E2]">
                <img src={`/s-06/s-06j/${item.gambar}`} alt={`Ilustrasi ${item.judul.toLowerCase()}`} loading="lazy" className="mx-auto h-40 w-full bg-[#FFFCF6] object-contain p-2" />
                <div className="flex gap-3 p-4">
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#4A6E54] text-sm font-bold text-white">{index + 1}</span>
                  <div><h3 className="text-sm font-bold text-[#1D2B29]">{item.judul}</h3><p className="mt-1.5 text-sm leading-relaxed text-[#33443F]">{item.isi}</p></div>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="mt-8">
          <h2 className="text-lg font-extrabold text-[#1D2B29]">Hal yang Perlu Dihindari Selama Kehamilan</h2>
          <ul className="mt-4 space-y-4">
            {hindari.map((item) => (
              <li key={item.gambar} className="overflow-hidden rounded-[20px] bg-white ring-1 ring-[#D9E7E2]">
                <img src={`/s-06/s-06j/${item.gambar}`} alt={`Ilustrasi ${item.judul.toLowerCase()}`} loading="lazy" className="mx-auto h-40 w-full bg-[#FFF1E8] object-contain p-2" />
                <div className="p-4"><h3 className="text-sm font-bold text-[#1D2B29]">{item.judul}</h3><p className="mt-1.5 text-sm leading-relaxed text-[#33443F]">{item.isi}</p></div>
              </li>
            ))}
          </ul>
        </section>
        <section aria-label="Pesan penutup" className="relative mt-8 overflow-hidden rounded-[22px] bg-[#EAF4F0] px-5 py-6">
          <Flower2 aria-hidden="true" className="absolute right-4 top-4 size-6 text-[#7AAE9A]/60" strokeWidth={1.5} />
          <p className="text-xs font-extrabold tracking-widest text-[#4A6E54]">Pesan untuk Bunda</p>
          <p className="mt-4 text-xl font-bold leading-snug text-[#1D2B29]">Kehamilan yang sehat dimulai dari perhatian kecil setiap hari.</p>
          <p className="mt-3 text-sm leading-relaxed text-[#33443F]">Jangan ragu untuk mencatat keluhan dan berkonsultasi dengan bidan di setiap tahap kehamilan Bunda.</p>
        </section>
        <button type="button" onClick={onBack} className="mt-6 min-h-11 w-full rounded-full bg-[#4A6E54] px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D2B29]">Kembali ke Edukasi</button>
      </main>
    </div>
  )
}
