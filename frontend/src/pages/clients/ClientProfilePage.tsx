import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FolderOpen, Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { clientApi } from "@/services/apiServices";
import { formatDate, formatINR } from "@/lib/format";
import type { ClientProfileResponse } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { Button, Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

type TabKey = "invoices" | "estimates" | "challans" | "creditNotes" | "certificates";

export default function ClientProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<ClientProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>("invoices");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    clientApi
      .profile(id)
      .then(setData)
      .catch(() => toast.error("Failed to load client profile"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-80" />
        <Skeleton className="h-32" />
        <Skeleton className="h-72" />
      </div>
    );
  }
  if (!data) return null;

  const { client, stats } = data;
  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: "invoices", label: "Invoices", count: stats.invoiceCount },
    { key: "estimates", label: "Estimates", count: stats.estimateCount },
    { key: "challans", label: "Challans", count: stats.challanCount },
    { key: "creditNotes", label: "Credit Notes", count: stats.creditNoteCount },
    { key: "certificates", label: "Certificates", count: stats.wccCount },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        backTo="/clients"
        eyebrow="360° Client Ledger"
        title={client.name}
        accent={client.gstin || ""}
        subtitle={`${client.state || "Maharashtra"} (${client.stateCode || "27"})`}
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate(`/files/${client.id}`)}>
            <FolderOpen className="h-3.5 w-3.5" /> Project Files ({stats.projectCount})
          </Button>
        }
      />

      {/* Info + KPIs */}
      <div className="grid gap-4 lg:grid-cols-12">
        <SpotlightCard className="p-5 lg:col-span-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Contact &amp; Billing</p>
          <div className="mt-4 space-y-2.5 text-sm text-stone">
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted" /> {client.email || "—"}
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted" /> {client.phone || "—"}
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" /> {client.address || "—"}
            </p>
          </div>
        </SpotlightCard>

        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
          <SpotlightCard className="p-5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">Total Billed</span>
            <div className="mt-3 font-mono text-2xl font-semibold text-ivory tabular">{formatINR(stats.totalBilled, true)}</div>
            <p className="mt-1 text-xs text-muted">{stats.invoiceCount} invoices</p>
          </SpotlightCard>
          <SpotlightCard className="p-5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">Net After Credits</span>
            <div className="mt-3 font-mono text-2xl font-semibold text-[var(--accent)]-gradient tabular">{formatINR(stats.netBilled, true)}</div>
            <p className="mt-1 text-xs text-muted">{formatINR(stats.totalCredits, true)} credits</p>
          </SpotlightCard>
          <SpotlightCard className="p-5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">Pending Dues</span>
            <div className="mt-3 font-mono text-2xl font-semibold text-rose-600 dark:text-rose-300 tabular">{formatINR(stats.pendingAmount, true)}</div>
            <p className="mt-1 text-xs text-muted">Unpaid / Partial</p>
          </SpotlightCard>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "rounded-xl border px-3.5 py-2 text-xs font-medium transition",
              tab === t.key
                ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                : "border-[var(--line)] bg-[var(--bg)]/80 text-stone hover:text-ivory"
            )}
          >
            {t.label} <span className="ml-1 font-mono opacity-75">{t.count}</span>
          </button>
        ))}
      </div>

      <SpotlightCard className="overflow-x-auto">
        {tab === "invoices" && (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                <th className="px-6 py-3">Invoice No</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {data.invoices.map((i) => (
                <tr key={i.id} onClick={() => navigate(`/invoices/${i.id}/edit`)} className="cursor-pointer hover:bg-[var(--bg)]/80">
                  <td className="px-6 py-3 font-mono text-xs text-[var(--accent)]">{i.invoiceNo}</td>
                  <td className="px-6 py-3 font-mono text-xs text-stone">{formatDate(i.issuedAt)}</td>
                  <td className="px-6 py-3"><StatusBadge status={i.status} /></td>
                  <td className="px-6 py-3 text-right font-mono tabular">{formatINR(i.total)}</td>
                </tr>
              ))}
              {data.invoices.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-muted">No invoices yet.</td></tr>
              )}
            </tbody>
          </table>
        )}

        {tab === "estimates" && (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                <th className="px-6 py-3">Estimate No</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {data.estimates.map((e) => (
                <tr key={e.id} onClick={() => navigate(`/estimates/${e.id}/edit`)} className="cursor-pointer hover:bg-[var(--bg)]/80">
                  <td className="px-6 py-3 font-mono text-xs text-[var(--accent)]">{e.estimateNo}</td>
                  <td className="px-6 py-3 font-mono text-xs text-stone">{formatDate(e.estimateDate)}</td>
                  <td className="px-6 py-3"><StatusBadge status={e.status} /></td>
                  <td className="px-6 py-3 text-right font-mono tabular">{formatINR(e.total)}</td>
                </tr>
              ))}
              {data.estimates.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-muted">No estimates yet.</td></tr>
              )}
            </tbody>
          </table>
        )}

        {tab === "challans" && (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                <th className="px-6 py-3">Challan No</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Order No</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {data.challans.map((c) => (
                <tr key={c.id} onClick={() => navigate(`/challans/${c.id}/edit`)} className="cursor-pointer hover:bg-[var(--bg)]/80">
                  <td className="px-6 py-3 font-mono text-xs text-[var(--accent)]">{c.challanNo}</td>
                  <td className="px-6 py-3 font-mono text-xs text-stone">{formatDate(c.challanDate)}</td>
                  <td className="px-6 py-3 font-mono text-xs text-stone">{c.orderNo || "—"}</td>
                  <td className="px-6 py-3"><StatusBadge status={c.status} /></td>
                </tr>
              ))}
              {data.challans.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-muted">No challans yet.</td></tr>
              )}
            </tbody>
          </table>
        )}

        {tab === "creditNotes" && (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                <th className="px-6 py-3">Credit Note No</th>
                <th className="px-6 py-3">Bill Ref</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {data.creditNotes.map((cn) => (
                <tr key={cn.id} onClick={() => navigate(`/credit-notes/${cn.id}/edit`)} className="cursor-pointer hover:bg-[var(--bg)]/80">
                  <td className="px-6 py-3 font-mono text-xs text-[var(--accent)]">{cn.creditNoteNo}</td>
                  <td className="px-6 py-3 font-mono text-xs text-stone">{cn.billReferenceNo}</td>
                  <td className="px-6 py-3 font-mono text-xs text-stone">{formatDate(cn.creditNoteDate)}</td>
                  <td className="px-6 py-3 text-right font-mono tabular">{formatINR(cn.totalAmount)}</td>
                </tr>
              ))}
              {data.creditNotes.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-muted">No credit notes yet.</td></tr>
              )}
            </tbody>
          </table>
        )}

        {tab === "certificates" && (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                <th className="px-6 py-3">Ref No</th>
                <th className="px-6 py-3">PO No</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {data.certificates.map((w) => (
                <tr key={w.id} onClick={() => navigate(`/wcc/${w.id}/edit`)} className="cursor-pointer hover:bg-[var(--bg)]/80">
                  <td className="px-6 py-3 font-mono text-xs text-[var(--accent)]">{w.refNo}</td>
                  <td className="px-6 py-3 font-mono text-xs text-stone">{w.poNo || "—"}</td>
                  <td className="px-6 py-3 font-mono text-xs text-stone">{formatDate(w.certificateDate)}</td>
                  <td className="px-6 py-3 text-xs text-stone">{w.projectLocation || "—"}</td>
                </tr>
              ))}
              {data.certificates.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-muted">No certificates yet.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </SpotlightCard>
    </div>
  );
}
