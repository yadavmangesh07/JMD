import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Eye, FileCheck2, FileText, Pencil, Plus, Search, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { challanApi, convertApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Challan } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { PdfPreviewDrawer } from "@/components/studio/PdfPreviewDrawer";
import { Button, ConfirmModal, EmptyState, Skeleton } from "@/components/ui/primitives";

export default function ChallanListPage() {
  const [rows, setRows] = useState<Challan[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Challan | null>(null);
  const [pdfTarget, setPdfTarget] = useState<Challan | null>(null);
  const [converting, setConverting] = useState<string | null>(null);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      setRows(await challanApi.list());
    } catch {
      toast.error("Failed to load challans");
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
        r.challanNo.toLowerCase().includes(q) ||
        r.clientName?.toLowerCase().includes(q) ||
        r.orderNo?.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const convert = async (id: string, to: "invoice" | "wcc") => {
    setConverting(`${id}-${to}`);
    try {
      if (to === "invoice") {
        const inv = await convertApi.challanToInvoice(id);
        toast.success(`Created Invoice ${inv.invoiceNo}`);
        navigate(`/invoices/${inv.id}/edit`);
      } else {
        const wcc = await convertApi.challanToWcc(id);
        toast.success(`Created WCC ${wcc.refNo}`);
        navigate(`/wcc/${wcc.id}/edit`);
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
      await challanApi.delete(deleteTarget.id);
      toast.success("Challan deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Lifecycle Stage 02"
        title="Delivery"
        accent="Challans"
        subtitle="Track material dispatches and convert straight into a Tax Invoice or Work Certificate."
        actions={
          <Button onClick={() => navigate("/challans/new")}>
            <Plus className="h-4 w-4" /> New Challan
          </Button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          className="studio-input pl-10"
          placeholder="Search challan no, client, order no…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <Skeleton className="h-72" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No delivery challans"
          description="Create a challan directly or convert one from an approved estimate."
          action={<Button onClick={() => navigate("/challans/new")}><Plus className="h-4 w-4" /> New Challan</Button>}
        />
      ) : (
        <SpotlightCard className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                <th className="px-5 py-3.5">Challan No</th>
                <th className="px-5 py-3.5">Consignee</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Order No</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Convert / Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filtered.map((ch) => (
                <tr key={ch.id} className="transition hover:bg-[var(--bg)]/80">
                  <td className="px-5 py-3.5 font-mono text-xs text-[var(--accent)]">{ch.challanNo}</td>
                  <td className="px-5 py-3.5 font-medium text-ivory">{ch.clientName}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-stone">{formatDate(ch.challanDate)}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-stone">{ch.orderNo || "—"}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={ch.status} /></td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        loading={converting === `${ch.id}-invoice`}
                        onClick={() => ch.id && convert(ch.id, "invoice")}
                      >
                        <FileText className="h-3 w-3" /> <ArrowRight className="h-2.5 w-2.5" /> INV
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        loading={converting === `${ch.id}-wcc`}
                        onClick={() => ch.id && convert(ch.id, "wcc")}
                      >
                        <FileCheck2 className="h-3 w-3" /> <ArrowRight className="h-2.5 w-2.5" /> WCC
                      </Button>
                      <button onClick={() => setPdfTarget(ch)} className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-[var(--accent)]">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => navigate(`/challans/${ch.id}/edit`)} className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-ivory">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => setDeleteTarget(ch)} className="rounded-lg p-1.5 text-stone hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300">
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
        title={pdfTarget ? `Challan ${pdfTarget.challanNo}` : ""}
        filename={pdfTarget ? `Challan_${pdfTarget.challanNo.replace(/\//g, "-")}.pdf` : "challan.pdf"}
        loader={pdfTarget?.id ? () => challanApi.pdf(pdfTarget.id!) : null}
        onClose={() => setPdfTarget(null)}
      />

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete challan?"
        description={`Remove ${deleteTarget?.challanNo}?`}
      />
    </div>
  );
}
