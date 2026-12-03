import type { BirthPlan } from "@/data/db"

export function hitungProgress(plan: BirthPlan) {
  const fields = [plan.penolong, plan.tempatBersalin, plan.pendamping, plan.hpBidanSiaga, plan.donor1Nama, plan.donor1GolonganDarah, plan.donor2Nama, plan.donor2GolonganDarah, plan.transportasi]
  const inputsComplete = fields.filter((value) => Boolean(value.trim())).length + Number(plan.danaDikonfirmasi && plan.estimasiDana !== null)
  const checklistComplete = Object.values(plan.checklistPerlengkapan).filter(Boolean).length
  const signsComplete = Object.values(plan.tandaPersalinanDipahami).filter(Boolean).length
  return { complete: inputsComplete + checklistComplete + signsComplete, percent: Math.round(((inputsComplete + checklistComplete + signsComplete) / 25) * 100), checklistComplete, signsComplete }
}

export function parseEstimasiDana(value: unknown): number | null {
  const amount = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN
  return Number.isFinite(amount) && amount >= 0 ? amount : null
}

function sameFlags(a: Record<string, boolean>, b: Record<string, boolean>) {
  const aKeys = Object.keys(a).sort()
  const bKeys = Object.keys(b).sort()
  return aKeys.length === bKeys.length && aKeys.every((key, index) => key === bKeys[index] && a[key] === b[key])
}

export function sameBirthPlanContent(a: BirthPlan, b: BirthPlan) {
  return a.penolong === b.penolong && a.tempatBersalin === b.tempatBersalin && a.pendamping === b.pendamping
    && a.hpBidanSiaga === b.hpBidanSiaga && a.donor1Nama === b.donor1Nama && a.donor1GolonganDarah === b.donor1GolonganDarah
    && a.donor2Nama === b.donor2Nama && a.donor2GolonganDarah === b.donor2GolonganDarah && a.transportasi === b.transportasi
    && a.estimasiDana === b.estimasiDana && sameFlags(a.checklistPerlengkapan, b.checklistPerlengkapan)
    && sameFlags(a.tandaPersalinanDipahami, b.tandaPersalinanDipahami)
}
