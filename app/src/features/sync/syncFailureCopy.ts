const tableLabels: Record<string, string> = {
  anc_visits: "Jadwal ANC",
  screening_results: "Hasil skrining",
  weight_entries: "Catatan berat",
  diary_entries: "Catatan harian",
  nifas_screenings: "Skrining nifas",
}

export function syncFailureMessage(error: unknown, table?: string): string {
  const value = error && typeof error === "object" ? error as { code?: unknown; message?: unknown } : {}
  const code = typeof value.code === "string" ? value.code : ""
  const message = typeof value.message === "string" ? value.message.toLowerCase() : ""
  const label = tableLabels[table ?? ""]

  if (code === "22P02") {
    return `${label ? `${label} memiliki` : "Data memiliki"} format ID yang tidak sesuai${/uuid/.test(message) ? " (UUID)" : ""} (22P02). Data tetap tersimpan di perangkat.`
  }
  if (["42501", "401", "403", "PGRST301"].includes(code) || /row-level|permission|jwt/.test(message)) {
    return `Server menolak izin akun${code ? ` (${code})` : ""}. Data tetap tersimpan di perangkat.`
  }
  if (code === "23505" || /duplicate key|unique constraint/.test(message)) {
    return "Data sudah ada di akun, tetapi server belum mengonfirmasi pengiriman ulang. Data tetap tersimpan di perangkat."
  }
  if (["42P01", "42703", "PGRST204", "PGRST205"].includes(code)) {
    return `Struktur data server belum cocok dengan aplikasi${code ? ` (${code})` : ""}. Data tetap tersimpan di perangkat.`
  }
  if (["23503"].includes(code) || /foreign key/.test(message)) {
    return `Data pendukung akun belum tersedia di server${code ? ` (${code})` : ""}. Data tetap tersimpan di perangkat.`
  }
  if (/failed to fetch|network|fetch error|timeout/.test(message)) {
    return "Layanan sinkronisasi belum dapat dijangkau. Data tetap tersimpan di perangkat."
  }
  return `Pengiriman ditolak atau belum dapat dipastikan${code ? ` (${code})` : ""}. Data tetap tersimpan di perangkat.`
}
