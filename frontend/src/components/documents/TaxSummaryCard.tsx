import { formatINR } from "@/lib/format";
import type { TaxSummary } from "@/lib/tax";

export function TaxSummaryCard({
  summary,
  supplierStateCode,
  recipientStateCode,
}: {
  summary: TaxSummary;
  supplierStateCode: string;
  recipientStateCode: string;
}) {
  return (
    <div className="glass-panel brk p-6">
      <div className="mb-4 flex items-center justify-between">
        <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">Tax Breakdown</span>
        <span className="font-mono-tech border border-[var(--line)] bg-[var(--bg)] px-2.5 py-0.5 text-[10px] text-[var(--fg-2)]">
          {summary.interState ? `IGST (${supplierStateCode} → ${recipientStateCode})` : `CGST + SGST (${supplierStateCode})`}
        </span>
      </div>

      <div className="space-y-2.5 text-sm">
        <div className="flex justify-between text-stone">
          <span>Taxable Subtotal</span>
          <span className="font-mono text-ivory tabular">{formatINR(summary.subtotal)}</span>
        </div>
        {summary.interState ? (
          <div className="flex justify-between text-stone">
            <span>IGST</span>
            <span className="font-mono text-ivory tabular">{formatINR(summary.igstAmount)}</span>
          </div>
        ) : (
          <>
            <div className="flex justify-between text-stone">
              <span>CGST</span>
              <span className="font-mono text-ivory tabular">{formatINR(summary.cgstAmount)}</span>
            </div>
            <div className="flex justify-between text-stone">
              <span>SGST</span>
              <span className="font-mono text-ivory tabular">{formatINR(summary.sgstAmount)}</span>
            </div>
          </>
        )}
        {summary.roundOff !== 0 && (
          <div className="flex justify-between text-xs text-muted">
            <span>Round Off</span>
            <span className="font-mono tabular">{summary.roundOff > 0 ? "+" : ""}{summary.roundOff.toFixed(2)}</span>
          </div>
        )}
        <div className="my-3 h-px bg-[var(--line-strong)]" />
        <div className="flex items-baseline justify-between">
          <span className="font-display text-lg font-extrabold uppercase tracking-wider text-[var(--fg)]">Grand Total</span>
          <span className="font-mono text-2xl font-bold text-[var(--accent)] tabular">{formatINR(summary.grandTotal)}</span>
        </div>
      </div>
    </div>
  );
}
