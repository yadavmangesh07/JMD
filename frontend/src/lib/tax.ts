import type { LineItem } from "@/types";

export interface TaxSummary {
  subtotal: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTax: number;
  roundOff: number;
  grandTotal: number;
  interState: boolean;
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function resolveStateCode(explicit?: string, gstin?: string, fallback = "27"): string {
  if (explicit && /^\d{2}$/.test(explicit.trim())) return explicit.trim();
  if (gstin && gstin.trim().length >= 2 && /^\d{2}$/.test(gstin.trim().slice(0, 2))) {
    return gstin.trim().slice(0, 2);
  }
  return fallback;
}

/**
 * Mirrors backend TaxCalculator.java exactly so live previews match persisted BigDecimal totals.
 */
export function calculateTax(
  items: LineItem[] = [],
  supplierStateCode = "27",
  recipientStateCode = "27"
): TaxSummary {
  const interState = supplierStateCode.trim() !== recipientStateCode.trim();
  let subtotal = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  for (const item of items) {
    const qty = Number(item.qty) || 0;
    const rate = Number(item.rate) || 0;
    const taxRate = Number(item.taxRate) || 0;
    const taxable = r2(qty * rate);
    const lineTax = r2((taxable * taxRate) / 100);
    subtotal += taxable;
    if (interState) {
      igst += lineTax;
    } else {
      const half = r2(lineTax / 2);
      cgst += half;
      sgst += r2(lineTax - half);
    }
  }

  const totalTax = r2(cgst + sgst + igst);
  const rawTotal = r2(subtotal + totalTax);
  const grandTotal = Math.round(rawTotal);
  const roundOff = r2(grandTotal - rawTotal);

  return {
    subtotal: r2(subtotal),
    cgstAmount: r2(cgst),
    sgstAmount: r2(sgst),
    igstAmount: r2(igst),
    totalTax,
    roundOff,
    grandTotal,
    interState,
  };
}
