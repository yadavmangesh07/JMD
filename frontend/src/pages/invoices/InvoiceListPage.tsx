import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Mail,
  Pencil,
  Plus,
  ReceiptIndianRupee,
  Search,
  Trash2,
  Truck,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { clientApi, convertApi, invoiceApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { formatDate, formatINR } from "@/lib/format";
import { openBlobDownload } from "@/lib/utils";
import type { Client, Invoice, PageResponse } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { PdfPreviewDrawer } from "@/components/studio/PdfPreviewDrawer";
import { Button, ConfirmModal, EmptyState, Modal, Skeleton } from "@/components/ui/primitives";

export default function InvoiceListPage() {
  const [pageData, setPageData] = useState<PageResponse<Invoice> | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [clientId, setClientId] = useState("ALL");

  const [pdfTarget, setPdfTarget] = useState<Invoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);
  const [ewayTarget, setEwayTarget] = useState<Invoice | null>(null);
  const [ewayNo, setEwayNo] = useState("");
  const [emailTarget, setEmailTarget] = useState<Invoice | null>(null);
  const [toEmail, setToEmail] = useState("");
  const [emailMsg, setEmailMsg] = useState("");
  const [emailFiles, setEmailFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);

  const [payTarget, setPayTarget] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState("0");
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const res = await invoiceApi.search({
        page,
        size: 15,
        q: q.trim() || undefined,
        status: status !== "ALL" ? status : undefined,
        clientId: clientId !== "ALL" ? clientId : undefined,
        sort: "issuedAt,desc",
      });
      setPageData(res);
    } catch {
      toast.error("Failed to load invoices");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    clientApi.list().then(setClients).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 180);
    return () => clearTimeout(t);
  }, [page, q, status, clientId]);

  const handleDelete = async () => {
    if (!deleteTarget?.id) return;
    try {
      await invoiceApi.delete(deleteTarget.id);
      toast.success("Invoice deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleEwayJson = async (inv: Invoice) => {
    if (!inv.id) return;
    try {
      const blob = await invoiceApi.ewayJson(inv.id);
      openBlobDownload(blob, `ewaybill_${inv.invoiceNo.replace(/\//g, "-")}.json`);
      toast.success("E-Way JSON downloaded");
    } catch (err) {
      toast.error(getApiError(err, "E-Way JSON generation failed"));
    }
  };

  const saveEway = async () => {
    if (!ewayTarget?.id) return;
    try {
      await invoiceApi.updateEwayBill(ewayTarget.id, ewayNo);
      toast.success("E-Way Bill number updated");
      setEwayTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const savePayment = async () => {
    if (!payTarget?.id) return;
    try {
      await invoiceApi.recordPayment(payTarget.id, Number(payAmount) || 0);
      toast.success("Payment recorded");
      setPayTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const sendEmail = async () => {
    if (!emailTarget?.id || !toEmail.trim()) return toast.error("Recipient email is required");
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("toEmail", toEmail.trim());
      if (emailMsg.trim()) fd.append("message", emailMsg.trim());
      emailFiles.forEach((f) => fd.append("files", f));
      await invoiceApi.sendEmail(emailTarget.id, fd);
      toast.success(`Invoice sent to ${toEmail}`);
      setEmailTarget(null);
    } catch (err) {
      toast.error(getApiError(err, "Email dispatch failed — check SMTP config"));
    } finally {
      setSending(false);
    }
  };

  const rows = pageData?.content || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Lifecycle Stage 03"
        title="Tax"
        accent="Invoices"
        subtitle="Paginated GST billing ledger with payment tracking, E-Way Bill JSON, email dispatch, and 1-click Credit Note / WCC generation."
        actions={
          <Button onClick={() => navigate("/invoices/new")}>
            <Plus className="h-4 w-4" /> New Invoice
          </Button>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            className="studio-input pl-10"
            placeholder="Search invoice no, client, PO number…"
            value={q}
            onChange={(e) => {
              setPage(0);
              setQ(e.target.value);
            }}
          />
        </div>
        <select
          className="studio-input md:w-48"
          value={status}
          onChange={(e) => {
            setPage(0);
            setStatus(e.target.value);
          }}
        >
          <option value="ALL">All Statuses</option>
          {["DRAFT", "PENDING", "UNPAID", "PARTIAL", "PAID"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="studio-input md:w-56"
          value={clientId}
          onChange={(e) => {
            setPage(0);
            setClientId(e.target.value);
          }}
        >
          <option value="ALL">All Clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Skeleton className="h-80" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No invoices found"
          description="Try clearing filters or create a new GST tax invoice."
          action={<Button onClick={() => navigate("/invoices/new")}><Plus className="h-4 w-4" /> New Invoice</Button>}
        />
      ) : (
        <SpotlightCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                  <th className="px-5 py-3.5">Invoice</th>
                  <th className="px-5 py-3.5">Client</th>
                  <th className="px-5 py-3.5">Issued</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Total</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {rows.map((inv) => (
                  <tr key={inv.id} className="transition hover:bg-[var(--bg)]/80">
                    <td className="px-5 py-3.5">
                      <div className="font-mono text-xs text-[var(--accent)]">{inv.invoiceNo}</div>
                      {inv.ewayBillNo && (
                        <div className="mt-0.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-700 dark:text-emerald-300">EWB: {inv.ewayBillNo}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-ivory">{inv.clientName || "—"}</div>
                      <div className="font-mono text-[10px] text-muted">{inv.interState ? "IGST" : "CGST+SGST"}</div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-stone">{formatDate(inv.issuedAt)}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={inv.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="font-mono font-medium text-ivory tabular">{formatINR(inv.total)}</div>
                      {inv.status === "PARTIAL" && (
                        <div className="font-mono text-[10px] text-amber-700 dark:text-amber-300">Paid {formatINR(inv.amountPaid || 0)}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            setPayTarget(inv);
                            setPayAmount(String(inv.amountPaid || inv.total || 0));
                          }}
                          className="rounded-lg p-1.5 text-stone hover:bg-emerald-500/15 hover:text-emerald-700 dark:hover:text-emerald-300"
                          title="Record Payment"
                        >
                          <Wallet className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setPdfTarget(inv)}
                          className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-[var(--accent)]"
                          title="Preview PDF"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setEmailTarget(inv);
                            setToEmail(inv.clientEmail || "");
                            setEmailMsg("");
                            setEmailFiles([]);
                          }}
                          className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-sky-700 dark:hover:text-sky-300"
                          title="Send Email"
                        >
                          <Mail className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setEwayTarget(inv);
                            setEwayNo(inv.ewayBillNo || "");
                          }}
                          className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-ivory"
                          title="E-Way Bill"
                        >
                          <Truck className="h-4 w-4" />
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              const cn = await convertApi.invoiceToCreditNote(inv.id!);
                              toast.success(`Created Credit Note ${cn.creditNoteNo}`);
                              navigate(`/credit-notes/${cn.id}/edit`);
                            } catch (err) {
                              toast.error(getApiError(err));
                            }
                          }}
                          className="rounded-lg p-1.5 text-stone hover:bg-[var(--accent)]/15 hover:text-[var(--accent)]"
                          title="Convert to Credit Note"
                        >
                          <ReceiptIndianRupee className="h-4 w-4" />
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              const wcc = await convertApi.invoiceToWcc(inv.id!);
                              toast.success(`Created WCC ${wcc.refNo}`);
                              navigate(`/wcc/${wcc.id}/edit`);
                            } catch (err) {
                              toast.error(getApiError(err));
                            }
                          }}
                          className="rounded-lg p-1.5 text-stone hover:bg-[var(--accent)]/15 hover:text-[var(--accent)]"
                          title="Convert to WCC"
                        >
                          <FileCheck2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => navigate(`/invoices/${inv.id}/edit`)}
                          className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-ivory"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(inv)}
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
          </div>

          {/* Pagination */}
          {pageData && pageData.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--line)] px-5 py-3 text-xs text-stone">
              <span>
                Page {pageData.number + 1} of {pageData.totalPages} · {pageData.totalElements} invoices
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={pageData.first} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Button>
                <Button variant="outline" size="sm" disabled={pageData.last} onClick={() => setPage((p) => p + 1)}>
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </SpotlightCard>
      )}

      {/* E-Way Modal */}
      <Modal
        open={!!ewayTarget}
        onClose={() => setEwayTarget(null)}
        title={`E-Way Bill — ${ewayTarget?.invoiceNo || ""}`}
        subtitle="Download GST Portal JSON or save your generated 12-digit E-Way Bill number."
      >
        <div className="space-y-4">
          <Button variant="outline" className="w-full" onClick={() => ewayTarget && handleEwayJson(ewayTarget)}>
            <Download className="h-4 w-4" /> Download E-Way JSON
          </Button>
          <div>
            <label className="studio-label">12-Digit E-Way Bill Number</label>
            <input className="studio-input font-mono" value={ewayNo} onChange={(e) => setEwayNo(e.target.value)} placeholder="141234567890" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEwayTarget(null)}>Cancel</Button>
            <Button onClick={saveEway}>Save Number</Button>
          </div>
        </div>
      </Modal>

      {/* Payment Modal */}
      <Modal
        open={!!payTarget}
        onClose={() => setPayTarget(null)}
        title={`Record Payment — ${payTarget?.invoiceNo || ""}`}
        subtitle={`Invoice Total: ${formatINR(payTarget?.total || 0)}`}
      >
        <div className="space-y-4">
          <div>
            <label className="studio-label">Amount Paid (₹)</label>
            <input
              type="number"
              step="0.01"
              className="studio-input font-mono text-lg tabular"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button variant="subtle" size="sm" onClick={() => setPayAmount(String(payTarget?.total || 0))}>
              Mark Full Paid <ArrowRight className="h-3 w-3" />
            </Button>
            <Button variant="subtle" size="sm" onClick={() => setPayAmount("0")}>
              Reset Unpaid
            </Button>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setPayTarget(null)}>Cancel</Button>
            <Button onClick={savePayment}>Save Payment</Button>
          </div>
        </div>
      </Modal>

      {/* Email Modal */}
      <Modal
        open={!!emailTarget}
        onClose={() => setEmailTarget(null)}
        title={`Email Invoice — ${emailTarget?.invoiceNo || ""}`}
        subtitle="Dispatches our dark/gold invoice email with the PDF attached."
      >
        <div className="space-y-4">
          <div>
            <label className="studio-label">Recipient Email *</label>
            <input type="email" className="studio-input" value={toEmail} onChange={(e) => setToEmail(e.target.value)} placeholder="accounts@client.com" />
          </div>
          <div>
            <label className="studio-label">Custom Message (optional)</label>
            <textarea rows={3} className="studio-input" value={emailMsg} onChange={(e) => setEmailMsg(e.target.value)} />
          </div>
          <div>
            <label className="studio-label">Additional Attachments</label>
            <input
              type="file"
              multiple
              onChange={(e) => setEmailFiles(Array.from(e.target.files || []))}
              className="block w-full text-xs text-stone file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--accent)]/15 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--accent)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEmailTarget(null)}>Cancel</Button>
            <Button onClick={sendEmail} loading={sending}>Send Email</Button>
          </div>
        </div>
      </Modal>

      <PdfPreviewDrawer
        open={!!pdfTarget}
        title={pdfTarget ? `Invoice ${pdfTarget.invoiceNo}` : ""}
        filename={pdfTarget ? `Invoice_${pdfTarget.invoiceNo.replace(/\//g, "-")}.pdf` : "invoice.pdf"}
        loader={pdfTarget?.id ? () => invoiceApi.pdf(pdfTarget.id!) : null}
        onClose={() => setPdfTarget(null)}
      />

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete invoice?"
        description={`Delete invoice ${deleteTarget?.invoiceNo}?`}
      />
    </div>
  );
}
