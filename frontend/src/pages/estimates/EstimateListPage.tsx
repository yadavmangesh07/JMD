import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Calculator, Eye, FileText, Pencil, Plus, Search, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { convertApi, estimateApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { formatDate, formatINR } from "@/lib/format";
import type { Estimate } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { PdfPreviewDrawer } from "@/components/studio/PdfPreviewDrawer";
import { Button, ConfirmModal, EmptyState, Skeleton } from "@/components/ui/primitives";

export default function EstimateListPage() {
  const [rows, setRows] = useState<Estimate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Estimate | null>(null);
  const [pdfTarget, setPdfTarget] = useState<Estimate | null>(null);
  const [converting, setConverting] = useState<string | null>(null);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      setRows(await estimateApi.list());
    } catch {
      toast.error("Failed to load estimates");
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
        r.estimateNo.toLowerCase().includes(q) ||
        r.clientName?.toLowerCase().includes(q) ||
        r.subject?.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const convert = async (id: string, target: "challan" | "invoice") => {
    setConverting(`${id}-${target}`);
    try {
      if (target === "challan") {
        const ch = await convertApi.estimateToChallan(id);
        toast.success(`Created Challan ${ch.challanNo}`);
        navigate(`/challans/${ch.id}/edit`);
      } else {
        const inv = await convertApi.estimateToInvoice(id);
        toast.success(`Created Invoice ${inv.invoiceNo}`);
        navigate(`/invoices/${inv.id}/edit`);
      }
    } catch (err) {
      toast.error(getApiError(err, "Conversion failed"));
    } finally {
      setConverting(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget?.id) return;
    try {
      await estimateApi.delete(deleteTarget.id);
      toast.success("Estimate deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Lifecycle Stage 01"
        title="Estimates &"
        accent="Quotations"
        subtitle="Draft proposals with exact GST math and convert to a Delivery Challan or Tax Invoice in one click."
        actions={
          <Button onClick={() => navigate("/estimates/new")}>
            <Plus className="h-4 w-4" /> New Estimate
          </Button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          className="studio-input pl-10"
          placeholder="Search estimate no, client, subject…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <Skeleton className="h-72" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Calculator}
          title="No estimates yet"
          description="Create your first commercial quotation to kick off the studio pipeline."
          action={<Button onClick={() => navigate("/estimates/new")}><Plus className="h-4 w-4" /> New Estimate</Button>}
        />
      ) : (
        <SpotlightCard className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                <th className="px-5 py-3.5">Estimate No</th>
                <th className="px-5 py-3.5">Client</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Total</th>
                <th className="px-5 py-3.5 text-right">Convert / Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filtered.map((est) => (
                <tr key={est.id} className="transition hover:bg-[var(--bg)]/80">
                  <td className="px-5 py-3.5 font-mono text-xs text-[var(--accent)]">{est.estimateNo}</td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-ivory">{est.clientName}</div>
                    {est.subject && <div className="truncate text-xs text-muted">{est.subject}</div>}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-stone">{formatDate(est.estimateDate)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={est.status} /></td>
                  <td className="px-5 py-3.5 text-right font-mono font-medium text-ivory tabular">{formatINR(est.total)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        loading={converting === `${est.id}-challan`}
                        onClick={() => est.id && convert(est.id, "challan")}
                        title="Convert to Delivery Challan"
                      >
                        <Truck className="h-3 w-3" /> <ArrowRight className="h-2.5 w-2.5" /> DC
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        loading={converting === `${est.id}-invoice`}
                        onClick={() => est.id && convert(est.id, "invoice")}
                        title="Convert to Tax Invoice"
                      >
                        <FileText className="h-3 w-3" /> <ArrowRight className="h-2.5 w-2.5" /> INV
                      </Button>
                      <button
                        onClick={() => setPdfTarget(est)}
                        className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-[var(--accent)]"
                        title="Preview PDF"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => navigate(`/estimates/${est.id}/edit`)}
                        className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-ivory"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(est)}
                        className="rounded-lg p-1.5 text-stone hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
        title={pdfTarget ? `Estimate ${pdfTarget.estimateNo}` : ""}
        filename={pdfTarget ? `Estimate_${pdfTarget.estimateNo.replace(/\//g, "-")}.pdf` : "estimate.pdf"}
        loader={pdfTarget?.id ? () => estimateApi.pdf(pdfTarget.id!) : null}
        onClose={() => setPdfTarget(null)}
      />

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete estimate?"
        description={`Delete ${deleteTarget?.estimateNo}? Already converted challans/invoices remain intact.`}
      />
    </div>
  );
}
