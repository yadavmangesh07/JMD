import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, Pencil, Plus, ReceiptIndianRupee, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { creditNoteApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { formatDate, formatINR } from "@/lib/format";
import type { CreditNote } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { PdfPreviewDrawer } from "@/components/studio/PdfPreviewDrawer";
import { Button, ConfirmModal, EmptyState, Skeleton } from "@/components/ui/primitives";

export default function CreditNoteListPage() {
  const [rows, setRows] = useState<CreditNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pdfTarget, setPdfTarget] = useState<CreditNote | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CreditNote | null>(null);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      setRows(await creditNoteApi.list());
    } catch {
      toast.error("Failed to load credit notes");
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
        r.creditNoteNo.toLowerCase().includes(q) ||
        r.clientName?.toLowerCase().includes(q) ||
        r.billReferenceNo?.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const handleDelete = async () => {
    if (!deleteTarget?.id) return;
    try {
      await creditNoteApi.delete(deleteTarget.id);
      toast.success("Credit Note deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Lifecycle Stage 04"
        title="Credit"
        accent="Notes"
        subtitle="Issue accurate GST credit adjustments linked directly back to original invoices."
        actions={<Button onClick={() => navigate("/credit-notes/new")}><Plus className="h-4 w-4" /> New Credit Note</Button>}
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input className="studio-input pl-10" placeholder="Search credit note, invoice ref, client…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <Skeleton className="h-72" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ReceiptIndianRupee}
          title="No credit notes"
          description="Create a credit note or convert any invoice from the Invoices page."
          action={<Button onClick={() => navigate("/credit-notes/new")}><Plus className="h-4 w-4" /> New Credit Note</Button>}
        />
      ) : (
        <SpotlightCard className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                <th className="px-5 py-3.5">Credit Note No</th>
                <th className="px-5 py-3.5">Bill Ref</th>
                <th className="px-5 py-3.5">Client</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filtered.map((cn) => (
                <tr key={cn.id} className="hover:bg-[var(--bg)]/80">
                  <td className="px-5 py-3.5 font-mono text-xs text-[var(--accent)]">{cn.creditNoteNo}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-stone">{cn.billReferenceNo}</td>
                  <td className="px-5 py-3.5 font-medium text-ivory">{cn.clientName}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-stone">{formatDate(cn.creditNoteDate)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={cn.status} /></td>
                  <td className="px-5 py-3.5 text-right font-mono font-medium text-ivory tabular">{formatINR(cn.totalAmount)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button onClick={() => setPdfTarget(cn)} className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-[var(--accent)]"><Eye className="h-4 w-4" /></button>
                      <button onClick={() => navigate(`/credit-notes/${cn.id}/edit`)} className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-ivory"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setDeleteTarget(cn)} className="rounded-lg p-1.5 text-stone hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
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
        title={pdfTarget ? `Credit Note ${pdfTarget.creditNoteNo}` : ""}
        filename={pdfTarget ? `CreditNote_${pdfTarget.creditNoteNo.replace(/\//g, "-")}.pdf` : "creditnote.pdf"}
        loader={pdfTarget?.id ? () => creditNoteApi.pdf(pdfTarget.id!) : null}
        onClose={() => setPdfTarget(null)}
      />

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete credit note?"
        description={`Delete ${deleteTarget?.creditNoteNo}?`}
      />
    </div>
  );
}
