import { ArrowRight, GitBranch } from "lucide-react";
import { Link } from "react-router-dom";
import type { DocType, DocumentRef } from "@/types";

function routeFor(ref: DocumentRef): string {
  switch (ref.type) {
    case "ESTIMATE":
      return `/estimates/${ref.id}/edit`;
    case "CHALLAN":
      return `/challans/${ref.id}/edit`;
    case "INVOICE":
      return `/invoices/${ref.id}/edit`;
    case "CREDIT_NOTE":
      return `/credit-notes/${ref.id}/edit`;
    case "WCC":
      return `/wcc/${ref.id}/edit`;
    default:
      return "/dashboard";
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
    <div className="glass-panel mb-6 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-xs">
      <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.15em] text-gold">
        <GitBranch className="h-3.5 w-3.5" /> Lineage
      </span>
      <span className="h-4 w-px bg-white/10" />

      {sourceRef && (
        <>
          <Link
            to={routeFor(sourceRef)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-stone transition hover:border-gold/40 hover:text-ivory"
          >
            <span className="text-[9px] uppercase text-muted">{sourceRef.type}</span>
            {sourceRef.docNo}
          </Link>
          <ArrowRight className="h-3.5 w-3.5 text-gold/70" />
        </>
      )}

      <span className="inline-flex items-center gap-1.5 rounded-lg border border-gold/40 bg-gold/10 px-2.5 py-1 font-mono text-[11px] font-medium text-gold-soft">
        <span className="text-[9px] uppercase opacity-75">{currentType.replace("_", " ")}</span>
        {currentNo || "Current"}
      </span>

      {convertedTo.length > 0 && (
        <>
          <ArrowRight className="h-3.5 w-3.5 text-gold/70" />
          <div className="flex flex-wrap items-center gap-2">
            {convertedTo.map((c) => (
              <Link
                key={`${c.type}-${c.id}`}
                to={routeFor(c)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300 transition hover:bg-emerald-400/20"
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
