import { useEffect, useState } from "react";
import { Download, Pencil, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { purchaseApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { formatDate, formatINR, toDateInput } from "@/lib/format";
import { exportPurchasesExcel } from "@/lib/exportExcel";
import { PAYMENT_MODES } from "@/lib/constants";
import type { Purchase, PurchaseStats } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { Button, ConfirmModal, EmptyState, Modal, Skeleton } from "@/components/ui/primitives";

const BLANK: Partial<Purchase> = {
  storeName: "",
  invoiceNo: "",
  invoiceDate: toDateInput(),
  totalAmount: 0,
  amountPaid: 0,
  paymentMode: "Bank Transfer",
  paymentDate: toDateInput(),
  remarks: "",
};

export default function PurchasesPage() {
  const [rows, setRows] = useState<Purchase[]>([]);
  const [stats, setStats] = useState<PurchaseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Purchase> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Purchase | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [list, st] = await Promise.all([purchaseApi.list(), purchaseApi.stats()]);
      setRows(list);
      setStats(st);
    } catch {
      toast.error("Failed to load purchases");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.storeName?.trim()) return toast.error("Vendor / Store name required");
    setSaving(true);
    try {
      if (editing.id) {
        await purchaseApi.update(editing.id, editing);
        toast.success("Purchase updated");
      } else {
        await purchaseApi.create(editing);
        toast.success("Purchase recorded");
      }
      setEditing(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget?.id) return;
    try {
      await purchaseApi.delete(deleteTarget.id);
      toast.success("Purchase removed");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vendor Outflow"
        title="Purchase"
        accent="Ledger"
        subtitle="Track material purchases with automatic monthly & Indian Financial Year (Apr–Mar) analytics."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => exportPurchasesExcel(rows)} disabled={rows.length === 0}>
              <Download className="h-3.5 w-3.5" /> Export Excel
            </Button>
            <Button onClick={() => setEditing({ ...BLANK })}>
              <Plus className="h-4 w-4" /> Record Purchase
            </Button>
          </>
        }
      />

      {stats && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <SpotlightCard className="p-5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">This Month Expense</span>
            <div className="mt-3 font-mono text-2xl font-semibold text-ivory tabular">{formatINR(stats.monthly.totalExpense, true)}</div>
            <p className="mt-1 text-xs text-muted">Paid {formatINR(stats.monthly.totalPaid, true)}</p>
          </SpotlightCard>
          <SpotlightCard className="p-5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">This Month Payable</span>
            <div className="mt-3 font-mono text-2xl font-semibold text-rose-600 dark:text-rose-300 tabular">{formatINR(stats.monthly.totalUnpaid, true)}</div>
          </SpotlightCard>
          <SpotlightCard className="p-5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">FY {stats.yearly.financialYear} Total</span>
            <div className="mt-3 font-mono text-2xl font-semibold text-[var(--accent)]-gradient tabular">{formatINR(stats.yearly.totalExpense, true)}</div>
            <p className="mt-1 text-xs text-muted">Paid {formatINR(stats.yearly.totalPaid, true)}</p>
          </SpotlightCard>
          <SpotlightCard className="p-5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">FY Payable</span>
            <div className="mt-3 font-mono text-2xl font-semibold text-amber-700 dark:text-amber-300 tabular">{formatINR(stats.yearly.totalUnpaid, true)}</div>
          </SpotlightCard>
        </div>
      )}

      {loading ? (
        <Skeleton className="h-72" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No vendor purchases logged"
          description="Record supplier bills to track monthly cash outflow and payables."
          action={<Button onClick={() => setEditing({ ...BLANK })}><Plus className="h-4 w-4" /> Record Purchase</Button>}
        />
      ) : (
        <SpotlightCard className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Vendor</th>
                <th className="px-5 py-3.5">Bill No</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Total</th>
                <th className="px-5 py-3.5 text-right">Paid</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--bg)]/80">
                  <td className="px-5 py-3.5 font-mono text-xs text-stone">{formatDate(p.invoiceDate)}</td>
                  <td className="px-5 py-3.5 font-medium text-ivory">{p.storeName}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-[var(--accent)]">{p.invoiceNo || "—"}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={p.status} /></td>
                  <td className="px-5 py-3.5 text-right font-mono tabular">{formatINR(p.totalAmount)}</td>
                  <td className="px-5 py-3.5 text-right font-mono text-emerald-700 dark:text-emerald-300 tabular">{formatINR(p.amountPaid)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button onClick={() => setEditing(p)} className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-ivory"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setDeleteTarget(p)} className="rounded-lg p-1.5 text-stone hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SpotlightCard>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit Purchase" : "Record Purchase"}>
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="studio-label">Vendor / Store *</label>
                <input className="studio-input" value={editing.storeName || ""} onChange={(e) => setEditing({ ...editing, storeName: e.target.value })} />
              </div>
              <div>
                <label className="studio-label">Invoice No</label>
                <input className="studio-input font-mono" value={editing.invoiceNo || ""} onChange={(e) => setEditing({ ...editing, invoiceNo: e.target.value })} />
              </div>
              <div>
                <label className="studio-label">Invoice Date</label>
                <input type="date" className="studio-input font-mono" value={editing.invoiceDate || ""} onChange={(e) => setEditing({ ...editing, invoiceDate: e.target.value })} />
              </div>
              <div>
                <label className="studio-label">Total Amount (₹)</label>
                <input type="number" step="0.01" className="studio-input font-mono tabular" value={editing.totalAmount ?? 0} onChange={(e) => setEditing({ ...editing, totalAmount: parseFloat(e.target.value) || 0 })} />
              </div>
              <div>
                <label className="studio-label">Amount Paid (₹)</label>
                <input type="number" step="0.01" className="studio-input font-mono tabular" value={editing.amountPaid ?? 0} onChange={(e) => setEditing({ ...editing, amountPaid: parseFloat(e.target.value) || 0 })} />
              </div>
              <div>
                <label className="studio-label">Payment Mode</label>
                <select className="studio-input" value={editing.paymentMode || "Bank Transfer"} onChange={(e) => setEditing({ ...editing, paymentMode: e.target.value })}>
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="studio-label">Payment Date</label>
                <input type="date" className="studio-input font-mono" value={editing.paymentDate || ""} onChange={(e) => setEditing({ ...editing, paymentDate: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="studio-label">Remarks</label>
                <input className="studio-input" value={editing.remarks || ""} onChange={(e) => setEditing({ ...editing, remarks: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" loading={saving}>Save</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete purchase?"
        description={`Remove purchase record from ${deleteTarget?.storeName}?`}
      />
    </div>
  );
}
