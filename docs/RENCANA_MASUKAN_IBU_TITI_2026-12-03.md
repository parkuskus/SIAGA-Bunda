# Rencana tindak lanjut masukan Ibu Titi

**Status:** Disetujui pengguna pada 3 Desember 2026; diimplementasikan pada branch `titi-feedback`. Verifikasi visual di perangkat dan validasi pakar masih tertunda.

**Sumber:** `docs/Masukan Ibu Titi.pdf` (dua halaman, termasuk tangkapan layar) dan `app/public/logo-KIRA.png`.

## Perubahan yang disetujui

1. **Sapaan perkembangan janin.** Di `app/src/features/beranda/components/FetalDevelopmentCard.tsx`, tampilkan sapaan hangat berdasarkan usia kehamilan dan nama objek dari `janinWeekData.ts`. Bila HPHT belum tersedia, pertahankan ajakan melengkapi profil; jangan mengarang usia atau perbandingan ukuran.
2. **Kemajuan P4K di Beranda.** Tampilkan persentase kelengkapan P4K pada kartu Beranda yang membuka `BirthPlanScreen.tsx`, memakai perhitungan 25 butir yang sama dengan halaman P4K. Ini memperkuat kartu P4K, **bukan** menghapus batang kemajuan kehamilan, usia kehamilan, atau perkiraan lahir di `ProfileCard.tsx`. Perhatikan keadaan belum ada rencana, pembaruan setelah menyimpan, serta mode nifas.
3. **Pilihan “Tidak ada”.** Tambahkan ke daftar riwayat dan penyakit penyerta pada `PreeklamsiaScreen.tsx`. Pilihan ini saling meniadakan dengan faktor lain dan tetap memerlukan konfirmasi sebelum hasil dibuka; jangan menganggap daftar kosong sebagai jawaban “Tidak ada”.
4. **Konfirmasi preeklamsia.** Ganti teks centang menjadi “Saya sudah mengisi formulir sesuai dengan hasil pemeriksaan”. Pertahankan validasi wajib centang. Perubahan ini berlaku pada konfirmasi yang ditunjuk dalam tangkapan layar, bukan otomatis pada konfirmasi formulir lain.
5. **Peringatan tekanan darah.** Pada kolom sistolik dan diastolik skrining faktor risiko serta preeklamsia, ganti pesan menjadi “Di luar batas normal. Nilai tetap dapat disimpan.” Jangan mengganti seluruh `ReferenceHint.tsx` secara global karena komponen ini juga dipakai untuk pengukuran lain; ambang dan aturan klinis tidak berubah.
6. **Daftar tanda bahaya pada hasil.** Di `SkriningResultScreen.tsx`, tampilkan hanya `faktorRisiko` di daftar “Tanda bahaya ditemukan”. `faktorAman` seperti “Protein urine negatif” dan “Tidak ada faktor risiko tinggi NICE” tidak boleh diberi penanda bahaya merah; jika tetap ditampilkan, pisahkan dalam bagian netral. Pertahankan kategori, peringatan, dan tindakan darurat MERAH, termasuk saat faktor risiko tidak tersedia.
7. **Tombol chatbot KIRA.** Gunakan `logo-KIRA.png` untuk membuat tombol mengambang di `App.tsx` lebih mudah ditemukan. Identitas dan target ketuk tetap jelas tanpa hover pada ponsel; hover dan fokus desktop dapat menampilkan ajakan “Tanya KIRA”. Jaga aksesibilitas, keterbacaan gambar pada ukuran kecil, dan jarak dari navigasi bawah. Periksa ukuran aset sebelum dipakai di produksi.
8. **Kapitalisasi KIRA.** Seragamkan seluruh nama yang terlihat atau diucapkan kepada pengguna menjadi “KIRA”: `personality.ts`, `ChatbotPage.tsx`, `App.tsx`, hasil skrining, panduan awal, dan prompt/respons tetap di `supabase/functions/chat/handler.ts` serta teks chatbot terkait. Jangan ubah nama variabel, identitas data, atau teks umum yang kebetulan mengandung kata “kira” sebagai bagian kata lain.
9. **EPDS pada nifas.** Tambahkan kartu kesehatan mental pada tab Nifas di `SkriningPage.tsx`; gunakan kembali `MentalScreen.tsx`, aturan `epds.ts`, dan penyimpanan `mentalForm.ts`. Sertakan EPDS dalam hitungan kemajuan nifas dan status hasil; sesuaikan tautan dari `App.tsx`/`PsikologiScreen.tsx` yang sekarang membatasi akses ke mode hamil. Jaga mekanisme bantuan segera untuk jawaban tentang menyakiti diri, tanpa menambah ambang klinis baru.

## Urutan dan pemeriksaan

1. Dahulukan tampilan hasil yang memisahkan faktor aman dari bahaya serta akses EPDS nifas; keduanya menyentuh komunikasi keselamatan.
2. Lanjutkan pilihan dan konfirmasi preeklamsia serta pesan tekanan darah.
3. Selesaikan kartu Beranda dan identitas KIRA, lalu catat hasil implementasi di `docs/BACKLOG.md`.
4. Periksa kasus MERAH dengan faktor aman dan tanpa faktor risiko, pilihan “Tidak ada” yang bertentangan dengan faktor lain, EPDS hamil/nifas serta item menyakiti diri, konsistensi angka P4K sebelum/sesudah simpan dan saat offline, serta tombol KIRA pada ponsel, desktop, keyboard, dan layar kecil.
5. Jalankan `npm run build` dari `app/`; verifikasi visual dan alur pengguna tetap diperlukan karena proyek tidak memiliki suite tes otomatis.

**Batasan:** Tidak ada perubahan pada ambang, skor, atau kategori klinis tanpa validasi pakar.
