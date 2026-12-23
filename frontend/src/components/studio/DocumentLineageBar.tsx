import { ArrowRight, GitBranch } from "lucide-react";
import { Link } from "react-router-dom";
import type { DocType, DocumentRef } from "@/types";

function routeFor(ref: DocumentRef): string {
  switch (ref.type) {
    case "ESTIMATE": return `/estimates/${ref.id}/edit`;
    case "CHALLAN": return `/challans/${ref.id}/edit`;
    case "INVOICE": return `/invoices/${ref.id}/edit`;
    case "CREDIT_NOTE": return `/credit-notes/${ref.id}/edit`;
    case "WCC": return `/wcc/${ref.id}/edit`;
    default: return "/dashboard";
  }
}

export function DocumentLineageBar({
  currentType,
  currentNo,
  sourceRef,
  convertedTo = [],
}: {
  currentType: DocType;
  currentNo?: string;
  sourceRef?: DocumentRef;
  convertedTo?: DocumentRef[];
}) {
  if (!sourceRef && (!convertedTo || convertedTo.length === 0)) return null;

  return (
    <div className="glass-panel brk mb-6 flex flex-wrap items-center gap-3 px-4 py-3 text-xs">
      <span className="font-mono-tech inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
        <GitBranch className="h-3.5 w-3.5" /> Lineage
      </span>
      <span className="h-4 w-px bg-[var(--line)]" />

      {sourceRef && (
        <>
          <Link
            to={routeFor(sourceRef)}
            className="font-mono-tech inline-flex items-center gap-1.5 border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-[11px] text-[var(--fg-2)] transition hover:border-[var(--accent)] hover:text-[var(--fg)]"
          >
            <span className="text-[9px] uppercase opacity-70">{sourceRef.type}</span>
            {sourceRef.docNo}
          </Link>
          <ArrowRight className="h-3.5 w-3.5 text-[var(--accent)]" />
        </>
      )}

      <span className="font-mono-tech inline-flex items-center gap-1.5 border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)]">
        <span className="text-[9px] uppercase opacity-75">{currentType.replace("_", " ")}</span>
        {currentNo || "Current"}
      </span>

      {convertedTo.length > 0 && (
        <>
          <ArrowRight className="h-3.5 w-3.5 text-[var(--accent)]" />
          <div className="flex flex-wrap items-center gap-2">
            {convertedTo.map((c) => (
              <Link
                key={`${c.type}-${c.id}`}
                to={routeFor(c)}
                className="font-mono-tech inline-flex items-center gap-1.5 border border-emerald-600/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <span className="text-[9px] uppercase opacity-75">{c.type.replace("_", " ")}</span>
                {c.docNo}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
