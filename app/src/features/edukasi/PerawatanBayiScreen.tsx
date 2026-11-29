import { Flower2 } from "lucide-react"
import EdukasiDetailHeader from "./EdukasiDetailHeader"

const anjuran = [
  { judul: "Berikan ASI Eksklusif Sesering Mungkin", gambar: "hero.webp", isi: "Susui bayi sesuai keinginannya (on demand), minimal setiap 2–3 jam sekali (8–12 kali sehari), tanpa memberikan makanan atau minuman tambahan lain selain ASI hingga usia 6 bulan." },
  { judul: "Jaga Kehangatan Tubuh Bayi", gambar: "2-kehangatan-bayi.webp", isi: "Pakaikan pakaian yang lembut, kering, dan nyaman, gunakan topi atau selimut bila suhu ruangan dingin, serta segera ganti popok atau pakaian yang basah." },
  { judul: "Rawat Tali Pusat dengan Prinsip Bersih dan Kering", gambar: "3-tali-pusat.webp", isi: "Biarkan tali pusat terbuka dan kering tanpa membubuhkan ramuan, bedak, atau alkohol. Lipat bagian atas popok di bawah tali pusat agar tidak terkena urin atau tinja." },
  { judul: "Mandikan Bayi Secara Aman", gambar: "4-mandi-bayi.webp", isi: "Tunda memandikan bayi setidaknya hingga 6 jam setelah lahir (atau sesuai arahan tenaga kesehatan). Gunakan air hangat dan pastikan ruangan tidak berangin agar bayi tidak kedinginan." },
  { judul: "Pastikan Posisi Tidur Aman dan Pantau Kebersihan", gambar: "5-tidur-aman.webp", isi: "Tidurkan bayi dalam posisi telentang di atas permukaan kasur yang datar dan tidak terlalu empuk, serta bersihkan area lipatan kulit dan alat kelamin dari arah depan ke belakang saat mengganti popok." },
]

const hindari = [
  { judul: "Jangan Bedong Terlalu Ketat", gambar: "6-bedong-ketat.webp", isi: "Jangan membedong bayi terlalu ketat karena dapat membatasi gerak napas dan perkembangan pinggul bayi." },
  { judul: "Jauhkan Benda dari Wajah Bayi Saat Tidur", gambar: "7-benda-di-tempat-tidur.webp", isi: "Jangan menaruh bantal tebal, boneka, atau selimut longgar di sekitar wajah bayi saat tidur." },
  { judul: "Hindari Makanan atau Minuman Tambahan", gambar: "8-makanan-sebelum-6-bulan.webp", isi: "Jangan memberikan madu, air putih, susu formula, atau makanan padat sebelum bayi berusia 6 bulan tanpa indikasi medis." },
  { judul: "Jauhkan Asap Rokok dan Orang Sakit", gambar: "9-asap-rokok-dan-infeksi.webp", isi: "Jauhkan bayi dari paparan asap rokok dan orang yang sedang sakit menular (seperti batuk atau pilek)." },
]

export default function PerawatanBayiScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="-mx-4 -mt-5">
      <EdukasiDetailHeader nomor={9} label="Perawatan Bayi" judul="Panduan Perawatan Bayi Baru Lahir di Rumah" deskripsi="Rawat bayi dengan bersih dan aman selama masa neonatal." teksBagikan="Baca Panduan Perawatan Bayi Baru Lahir di SIAGA Bunda." onBack={onBack} />
      <main className="relative mx-4 rounded-t-[32px] bg-[#FFFCF6] px-5 pb-36 pt-5">
        <img src="/s-06/s-06i/1-asi-eksklusif-background.webp" alt="Bunda dan pasangan merawat bayi baru lahir" className="block h-auto w-full rounded-[20px]" />
        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-[#1D2B29]">Mengapa Perawatan Awal Bayi Baru Lahir Sangat Penting?</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#33443F]">Masa 28 hari pertama setelah lahir (masa neonatal) merupakan periode penyesuaian penting bagi bayi dari lingkungan dalam rahim ke dunia luar. Perawatan yang tepat dan bersih di rumah membantu menjaga suhu tubuh bayi tetap stabil, mencegah infeksi, dan mendukung tumbuh kembang optimal.</p>
        </section>
        <aside className="mt-5 rounded-[20px] bg-[#EAF4F0] p-4 text-sm leading-relaxed text-[#33443F]">Cuci tangan dengan sabun dan air mengalir sebelum dan sesudah memegang atau merawat bayi untuk mencegah penularan kuman.</aside>
        <section className="mt-8">
          <h2 className="text-lg font-extrabold text-[#1D2B29]">Panduan Perawatan Harian Bayi Baru Lahir</h2>
          <ol className="mt-4 space-y-4">
            {anjuran.map((item, index) => (
              <li key={item.gambar} className="overflow-hidden rounded-[20px] bg-white ring-1 ring-[#D9E7E2]">
                <img src={`/s-06/s-06i/${item.gambar}`} alt={`Ilustrasi ${item.judul.toLowerCase()}`} loading="lazy" className="mx-auto h-40 w-full bg-[#FFFCF6] object-contain p-2" />
                <div className="flex gap-3 p-4">
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#4A6E54] text-sm font-bold text-white">{index + 1}</span>
                  <div><h3 className="text-sm font-bold text-[#1D2B29]">{item.judul}</h3><p className="mt-1.5 text-sm leading-relaxed text-[#33443F]">{item.isi}</p></div>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="mt-8">
          <h2 className="text-lg font-extrabold text-[#1D2B29]">Hal yang Perlu Dihindari Saat Merawat Bayi</h2>
          <ul className="mt-4 space-y-4">
            {hindari.map((item) => (
              <li key={item.gambar} className="overflow-hidden rounded-[20px] bg-white ring-1 ring-[#D9E7E2]">
                <img src={`/s-06/s-06i/${item.gambar}`} alt={`Ilustrasi ${item.judul.toLowerCase()}`} loading="lazy" className="mx-auto h-40 w-full bg-[#FFF1E8] object-contain p-2" />
                <div className="p-4"><h3 className="text-sm font-bold text-[#1D2B29]">{item.judul}</h3><p className="mt-1.5 text-sm leading-relaxed text-[#33443F]">{item.isi}</p></div>
              </li>
            ))}
          </ul>
        </section>
        <section aria-label="Pesan penutup" className="relative mt-8 overflow-hidden rounded-[22px] bg-[#EAF4F0] px-5 py-6">
          <Flower2 aria-hidden="true" className="absolute right-4 top-4 size-6 text-[#7AAE9A]/60" strokeWidth={1.5} />
          <p className="text-xs font-extrabold tracking-widest text-[#4A6E54]">Pesan untuk Bunda</p>
          <p className="mt-4 text-xl font-bold leading-snug text-[#1D2B29]">Merawat bayi baru lahir membutuhkan kesabaran dan kasih sayang.</p>
          <p className="mt-3 text-sm leading-relaxed text-[#33443F]">Jangan ragu untuk meminta dukungan pasangan dan berkonsultasi dengan bidan pada jadwal kunjungan neonatal.</p>
        </section>
        <button type="button" onClick={onBack} className="mt-6 min-h-11 w-full rounded-full bg-[#4A6E54] px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D2B29]">Kembali ke Edukasi</button>
      </main>
    </div>
  )
}
