import { cn } from "@/lib/utils";

const MAP: Record<string, string> = {
  PAID: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  APPROVED: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  DELIVERED: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  COMPLETED: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  CONVERTED: "border-gold/35 bg-gold/15 text-gold-soft",
  INVOICED: "border-gold/35 bg-gold/15 text-gold-soft",
  ADJUSTED: "border-gold/35 bg-gold/15 text-gold-soft",
  PARTIAL: "border-amber-400/25 bg-amber-400/10 text-amber-300",
  SENT: "border-sky-400/25 bg-sky-400/10 text-sky-300",
  DISPATCHED: "border-sky-400/25 bg-sky-400/10 text-sky-300",
  ISSUED: "border-sky-400/25 bg-sky-400/10 text-sky-300",
  ONGOING: "border-sky-400/25 bg-sky-400/10 text-sky-300",
  PENDING: "border-rose-400/25 bg-rose-400/10 text-rose-300",
  UNPAID: "border-rose-400/25 bg-rose-400/10 text-rose-300",
  REJECTED: "border-rose-400/25 bg-rose-400/10 text-rose-300",
  DRAFT: "border-white/15 bg-white/[0.06] text-stone",
  ARCHIVED: "border-white/10 bg-white/[0.04] text-muted",
};

export function StatusBadge({ status }: { status?: string }) {
  const key = (status || "DRAFT").toUpperCase();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider",
        MAP[key] || MAP.DRAFT
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {key}
    </span>
  );
}
