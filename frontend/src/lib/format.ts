import { format, isValid, parseISO } from "date-fns";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const inrCompactFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(value?: number | null, compact = false): string {
  const num = Number(value ?? 0);
  if (compact) {
    if (Math.abs(num) >= 1_00_00_000) return `₹${(num / 1_00_00_000).toFixed(2)}Cr`;
    if (Math.abs(num) >= 1_00_000) return `₹${(num / 1_00_000).toFixed(2)}L`;
    return inrCompactFormatter.format(num);
  }
  return inrFormatter.format(num);
}

export function formatDate(iso?: string | null, pattern = "dd MMM yyyy"): string {
  if (!iso) return "—";
  const d = parseISO(iso);
  if (isValid(d)) return format(d, pattern);
  const fallback = new Date(iso);
  return isValid(fallback) ? format(fallback, pattern) : "—";
}

export function toDateInput(iso?: string | null): string {
  if (!iso) return format(new Date(), "yyyy-MM-dd");
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = new Date(iso);
  return isValid(d) ? format(d, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");
}

export function dateInputToIso(val?: string | null): string | undefined {
  if (!val) return undefined;
  const d = new Date(val.includes("T") ? val : `${val}T00:00:00.000Z`);
  return isValid(d) ? d.toISOString() : undefined;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
