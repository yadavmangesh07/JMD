import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, FileCheck2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { wccApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { WorkCompletionCertificate } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { PdfPreviewDrawer } from "@/components/studio/PdfPreviewDrawer";
import { Button, ConfirmModal, EmptyState, Skeleton } from "@/components/ui/primitives";

export default function WccListPage() {
  const [rows, setRows] = useState<WorkCompletionCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pdfTarget, setPdfTarget] = useState<WorkCompletionCertificate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkCompletionCertificate | null>(null);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      setRows(await wccApi.list());
    } catch {
      toast.error("Failed to load certificates");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.refNo.toLowerCase().includes(q) ||
        r.storeName?.toLowerCase().includes(q) ||
        r.poNo?.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const handleDelete = async () => {
    if (!deleteTarget?.id) return;
    try {
      await wccApi.delete(deleteTarget.id);
      toast.success("Certificate deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Lifecycle Stage 05"
        title="Work Completion"
        accent="Certificates"
        subtitle="Immutable handover certificates with unified studio A4 PDF rendering."
        actions={<Button onClick={() => navigate("/wcc/new")}><Plus className="h-4 w-4" /> New WCC</Button>}
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input className="studio-input pl-10" placeholder="Search ref no, store, PO…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <Skeleton className="h-72" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No certificates yet"
          description="Generate a WCC directly or convert one from a Challan or Invoice."
          action={<Button onClick={() => navigate("/wcc/new")}><Plus className="h-4 w-4" /> New WCC</Button>}
        />
      ) : (
        <SpotlightCard className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                <th className="px-5 py-3.5">Ref No</th>
                <th className="px-5 py-3.5">Store / Client</th>
                <th className="px-5 py-3.5">PO No</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Location</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filtered.map((w) => (
                <tr key={w.id} className="hover:bg-[var(--bg)]/80">
                  <td className="px-5 py-3.5 font-mono text-xs text-[var(--accent)]">{w.refNo}</td>
                  <td className="px-5 py-3.5 font-medium text-ivory">{w.storeName}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-stone">{w.poNo || "—"}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-stone">{formatDate(w.certificateDate)}</td>
                  <td className="px-5 py-3.5 max-w-xs truncate text-xs text-stone">{w.projectLocation || "—"}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button onClick={() => setPdfTarget(w)} className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-[var(--accent)]"><Eye className="h-4 w-4" /></button>
                      <button onClick={() => navigate(`/wcc/${w.id}/edit`)} className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-ivory"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setDeleteTarget(w)} className="rounded-lg p-1.5 text-stone hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SpotlightCard>
      )}

      <PdfPreviewDrawer
        open={!!pdfTarget}
        title={pdfTarget ? `WCC ${pdfTarget.refNo}` : ""}
        filename={pdfTarget ? `WCC_${pdfTarget.refNo.replace(/\//g, "-")}.pdf` : "wcc.pdf"}
        loader={pdfTarget?.id ? () => wccApi.pdf(pdfTarget.id!) : null}
        onClose={() => setPdfTarget(null)}
      />

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete certificate?"
        description={`Delete ${deleteTarget?.refNo}?`}
      />
    </div>
  );
}
