import { cn } from "@/lib/utils";

const MAP: Record<string, string> = {
  PAID: "border-emerald-600/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  APPROVED: "border-emerald-600/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  DELIVERED: "border-emerald-600/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  COMPLETED: "border-emerald-600/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  CONVERTED: "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)]",
  INVOICED: "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)]",
  ADJUSTED: "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)]",
  PARTIAL: "border-amber-600/35 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  SENT: "border-sky-600/35 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  DISPATCHED: "border-sky-600/35 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  ISSUED: "border-sky-600/35 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  ONGOING: "border-sky-600/35 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  PENDING: "border-rose-600/35 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  UNPAID: "border-rose-600/35 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  REJECTED: "border-rose-600/35 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  DRAFT: "border-[var(--line-strong)] bg-[var(--bg-2)] text-[var(--fg-2)]",
  ARCHIVED: "border-[var(--line)] bg-[var(--bg-2)] text-[var(--fg-3)]",
};

export function StatusBadge({ status }: { status?: string }) {
  const key = (status || "DRAFT").toUpperCase();
  return (
    <span
      className={cn(
        "font-mono-tech inline-flex items-center gap-1.5 border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em]",
        MAP[key] || MAP.DRAFT
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {key}
    </span>
  );
}
