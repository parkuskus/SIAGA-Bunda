export default function ReferenceHint({ text, warning, warningLabel = "Di luar rentang acuan" }: { text: string; warning: boolean; warningLabel?: string }) {
  return (
    <div className="mt-1.5 space-y-1 text-[11px] leading-snug text-[#33443F]">
      <p>{text}</p>
      {warning && <p role="status" aria-live="polite" className="font-semibold text-[#8A5B0A]">{warningLabel}. Nilai tetap dapat disimpan.</p>}
    </div>
  )
}
