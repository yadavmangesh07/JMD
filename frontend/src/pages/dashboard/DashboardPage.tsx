import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  Calculator,
  Clock,
  FileCheck2,
  FileText,
  IndianRupee,
  ReceiptIndianRupee,
  RefreshCw,
  ShoppingBag,
  Truck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { dashboardApi, invoiceApi } from "@/services/apiServices";
import { formatDate, formatINR } from "@/lib/format";
import type { DashboardStats } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { PdfPreviewDrawer } from "@/components/studio/PdfPreviewDrawer";
import { Button, Skeleton } from "@/components/ui/primitives";

const QUICK_CREATE = [
  { label: "New Estimate", to: "/estimates/new", icon: Calculator, sub: "Proposal & quote" },
  { label: "New Challan", to: "/challans/new", icon: Truck, sub: "Dispatch note" },
  { label: "New Invoice", to: "/invoices/new", icon: FileText, sub: "GST tax bill" },
  { label: "New Credit Note", to: "/credit-notes/new", icon: ReceiptIndianRupee, sub: "Adjustment" },
  { label: "New WCC", to: "/wcc/new", icon: FileCheck2, sub: "Handover cert" },
];

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pdfTarget, setPdfTarget] = useState<{ id: string; no: string } | null>(null);
  const navigate = useNavigate();

  const load = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    try {
      const data = await dashboardApi.stats(force);
      setStats(data);
    } catch {
      toast.error("Failed to load studio analytics");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-72" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-12">
          <Skeleton className="h-[380px] lg:col-span-8" />
          <Skeleton className="h-[380px] lg:col-span-4" />
        </div>
      </div>
    );
  }

  const maxPipeline = Math.max(1, ...(stats?.pipeline.map((p) => p.count) || [1]));

  const kpis = [
    {
      label: "Net Revenue",
      value: formatINR(stats?.netRevenue || 0, true),
      sub: `Gross ${formatINR(stats?.totalRevenue || 0, true)}`,
      icon: IndianRupee,
      tone: "text-[var(--accent)]",
    },
    {
      label: "Pending Dues",
      value: formatINR(stats?.pendingAmount || 0, true),
      sub: `Collected ${formatINR(stats?.collectedAmount || 0, true)}`,
      icon: Clock,
      tone: "text-rose-600 dark:text-rose-300",
    },
    {
      label: "Vendor Purchases",
      value: formatINR(stats?.totalPurchases || 0, true),
      sub: `${formatINR(stats?.totalCredits || 0, true)} credit notes`,
      icon: ShoppingBag,
      tone: "text-sky-700 dark:text-sky-300",
    },
    {
      label: "Active Clients",
      value: String(stats?.totalClients || 0),
      sub: `${stats?.totalInvoices || 0} invoices issued`,
      icon: Users,
      tone: "text-emerald-700 dark:text-emerald-300",
    },
  ];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Executive Studio"
        title="Financial"
        accent="Command"
        subtitle="Real-time revenue, collections, vendor outflow, and document conversion velocity."
        actions={
          <Button variant="outline" size="sm" onClick={() => load(true)} loading={refreshing}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        }
      />

      {/* Quick Create Deck */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {QUICK_CREATE.map((q, idx) => {
          const Icon = q.icon;
          return (
            <motion.button
              key={q.to}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              onClick={() => navigate(q.to)}
              className="group glass-panel flex items-center gap-3 rounded-none p-3.5 text-left transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)] transition group-hover:scale-105">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-ivory">{q.label}</span>
                <span className="block truncate text-[10px] text-muted">{q.sub}</span>
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* KPI Tiles */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k, idx) => {
          const Icon = k.icon;
          return (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + idx * 0.05 }}
            >
              <SpotlightCard className="p-6">
                <div className="flex items-start justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone">{k.label}</span>
                  <span className={`rounded-xl border border-[var(--line)] bg-[var(--bg-2)] p-2 ${k.tone}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-5 font-mono text-3xl font-semibold tracking-tight text-ivory tabular">{k.value}</div>
                <p className="mt-1.5 text-xs text-muted">{k.sub}</p>
              </SpotlightCard>
            </motion.div>
          );
        })}
      </div>

      {/* Charts & Pipeline */}
      <div className="grid gap-5 lg:grid-cols-12">
        <SpotlightCard className="p-6 lg:col-span-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-ivory">Revenue vs Expense</h2>
              <p className="text-xs text-stone">Rolling monthly cashflow across invoices &amp; vendor bills</p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono text-stone">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" /> Revenue
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--fg-2)]" /> Purchases
              </span>
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.monthlyStats || []} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="redArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c61019" stopOpacity={0.34} />
                    <stop offset="95%" stopColor="#c61019" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="slateArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#52494b" stopOpacity={0.26} />
                    <stop offset="95%" stopColor="#52494b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--line)" />
                <XAxis dataKey="month" stroke="var(--fg-3)" tick={{ fontSize: 11, fontFamily: "IBM Plex Mono" }} axisLine={false} tickLine={false} />
                <YAxis
                  stroke="var(--fg-3)"
                  tick={{ fontSize: 11, fontFamily: "IBM Plex Mono" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--plate)",
                    borderColor: "var(--accent)",
                    borderRadius: 4,
                    color: "var(--plate-fg)",
                    fontFamily: "IBM Plex Mono",
                    fontSize: 12,
                  }}
                  formatter={(v: any) => formatINR(Number(v))}
                />
                <Area type="monotone" dataKey="revenue" stroke="var(--accent)" strokeWidth={2.4} fill="url(#redArea)" />
                <Area type="monotone" dataKey="expense" stroke="var(--fg-2)" strokeWidth={1.8} fill="url(#slateArea)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-6 lg:col-span-4">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-ivory">Lifecycle Volume</h2>
            <p className="text-xs text-stone">Documents across every studio stage</p>
          </div>
          <div className="space-y-4">
            {(stats?.pipeline || []).map((stage) => {
              const pct = Math.max(6, Math.round((stage.count / maxPipeline) * 100));
              return (
                <div key={stage.stage} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone">{stage.stage}</span>
                    <span className="font-mono font-semibold text-ivory tabular">{stage.count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-2)]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.7, ease: "easeOut" }}
                      className="h-full bg-[var(--accent-solid)]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SpotlightCard>
      </div>

      {/* Recent Invoices */}
      <SpotlightCard className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-ivory">Recent Tax Invoices</h2>
            <p className="text-xs text-stone">Click any invoice to inspect its live PDF</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate("/invoices")}>
            View all <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                <th className="px-6 py-3">Invoice</th>
                <th className="px-6 py-3">Client</th>
                <th className="px-6 py-3">Issued</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {(stats?.recentInvoices || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm text-muted">
                    No invoices yet. Create your first invoice or convert an estimate.
                  </td>
                </tr>
              ) : (
                stats!.recentInvoices.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => inv.id && setPdfTarget({ id: inv.id, no: inv.invoiceNo })}
                    className="cursor-pointer transition hover:bg-[var(--bg-2)]"
                  >
                    <td className="px-6 py-3.5 font-mono text-xs text-[var(--accent)]">{inv.invoiceNo}</td>
                    <td className="px-6 py-3.5 font-medium text-ivory">{inv.clientName || "—"}</td>
                    <td className="px-6 py-3.5 font-mono text-xs text-stone">{formatDate(inv.issuedAt)}</td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono font-medium text-ivory tabular">
                      {formatINR(inv.total)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SpotlightCard>

      <PdfPreviewDrawer
        open={!!pdfTarget}
        title={pdfTarget ? `Invoice ${pdfTarget.no}` : ""}
        filename={pdfTarget ? `Invoice_${pdfTarget.no.replace(/\//g, "-")}.pdf` : "invoice.pdf"}
        loader={pdfTarget ? () => invoiceApi.pdf(pdfTarget.id) : null}
        onClose={() => setPdfTarget(null)}
      />
    </div>
  );
}
