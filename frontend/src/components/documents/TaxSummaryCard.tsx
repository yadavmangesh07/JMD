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
    <div className="glass-panel rounded-2xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Tax Breakdown</span>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-stone">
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
        <div className="my-3 h-px bg-white/10" />
        <div className="flex items-baseline justify-between">
          <span className="font-display text-sm font-semibold uppercase tracking-wider text-ivory">Grand Total</span>
          <span className="font-mono text-2xl font-semibold text-gold-gradient tabular">{formatINR(summary.grandTotal)}</span>
        </div>
      </div>
    </div>
  );
}
