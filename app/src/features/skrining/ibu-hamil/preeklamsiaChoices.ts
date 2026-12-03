export type PECheck = "pe" | "ht" | "ginjal" | "dm" | "autoimun" | "keluarga" | "tidak"

export function toggleRiwayat(current: PECheck[], id: PECheck): PECheck[] {
  if (current.includes(id)) return current.filter((item) => item !== id)
  return id === "tidak" ? ["tidak"] : [...current.filter((item) => item !== "tidak"), id]
}

export function restoreRiwayat(detail: Record<string, unknown>): PECheck[] {
  const selected = ([
    ["riwayatPE", "pe"], ["htKronik", "ht"], ["ginjalKronik", "ginjal"],
    ["diabetesMelitus", "dm"], ["autoimun", "autoimun"], ["riwayatKeluargaPE", "keluarga"],
  ] as const).filter(([field]) => detail[field] === true).map(([, key]) => key)
  return selected.length ? selected : Array.isArray(detail.riwayatPilihan) && detail.riwayatPilihan.includes("tidak") ? ["tidak"] : []
}
