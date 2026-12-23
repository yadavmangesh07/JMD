import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Download, Eye, FileCheck2, Paperclip, ReceiptIndianRupee, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";
import { clientApi, companyApi, convertApi, invoiceApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { dateInputToIso, formatBytes, toDateInput } from "@/lib/format";
import { calculateTax, resolveStateCode } from "@/lib/tax";
import { INDIAN_STATES, TRANSPORT_MODES } from "@/lib/constants";
import { openBlobDownload } from "@/lib/utils";
import type { Client, Invoice } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { DocumentLineageBar } from "@/components/studio/DocumentLineageBar";
import { PdfPreviewDrawer } from "@/components/studio/PdfPreviewDrawer";
import { LineItemsEditor } from "@/components/documents/LineItemsEditor";
import { TaxSummaryCard } from "@/components/documents/TaxSummaryCard";
import { Button, Skeleton } from "@/components/ui/primitives";

export default function InvoiceFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [supplierCode, setSupplierCode] = useState("27");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);

  const [form, setForm] = useState<Invoice>({
    invoiceNo: "",
    issuedAt: toDateInput(),
    dueDate: "",
    status: "PENDING",
    clientId: "",
    clientName: "",
    clientEmail: "",
    billingAddress: "",
    shippingAddress: "",
    clientGst: "",
    clientState: "Maharashtra",
    clientStateCode: "27",
    clientPincode: "",
    ewayBillNo: "",
    transportMode: "Road",
    challanNo: "",
    challanDate: "",
    poNumber: "",
    poDate: "",
    notes: "",
    amountPaid: 0,
    items: [{ description: "", hsnCode: "", uom: "SQFT", qty: 1, rate: 0, taxRate: 18 }],
  });

  useEffect(() => {
    Promise.all([
      clientApi.list(),
      companyApi.get().catch(() => null),
      isEdit ? invoiceApi.get(id!) : invoiceApi.nextNumber(),
    ])
      .then(([cls, comp, docOrNext]) => {
        setClients(cls);
        if (comp) setSupplierCode(resolveStateCode(comp.stateCode, comp.gstin, "27"));
        if (isEdit) {
          const inv = docOrNext as Invoice;
          setForm({
            ...inv,
            issuedAt: toDateInput(inv.issuedAt),
            dueDate: inv.dueDate ? toDateInput(inv.dueDate) : "",
            challanDate: inv.challanDate ? toDateInput(inv.challanDate) : "",
            poDate: inv.poDate ? toDateInput(inv.poDate) : "",
            items: inv.items?.length ? inv.items : [{ description: "", hsnCode: "", uom: "SQFT", qty: 1, rate: 0, taxRate: 18 }],
          });
        } else {
          setForm((f) => ({ ...f, invoiceNo: String(docOrNext || "") }));
        }
      })
      .catch(() => toast.error("Failed to load invoice"))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const applyClient = (clientId: string) => {
    const c = clients.find((x) => x.id === clientId);
    if (!c) return;
    setForm((f) => ({
      ...f,
      clientId: c.id,
      clientName: c.name,
      clientEmail: c.email || "",
      billingAddress: c.address || "",
      shippingAddress: c.shippingAddress || c.address || "",
      clientGst: c.gstin || "",
      clientState: c.state || "Maharashtra",
      clientStateCode: resolveStateCode(c.stateCode, c.gstin, supplierCode),
      clientPincode: c.pincode || "",
    }));
  };

  const recipientCode = resolveStateCode(form.clientStateCode, form.clientGst, supplierCode);
  const taxSummary = useMemo(
    () => calculateTax(form.items, supplierCode, recipientCode),
    [form.items, supplierCode, recipientCode]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientId && !form.clientName.trim()) return toast.error("Select a client");
    setSaving(true);
    try {
      const payload: Partial<Invoice> = {
        ...form,
        issuedAt: dateInputToIso(form.issuedAt),
        dueDate: form.dueDate ? dateInputToIso(form.dueDate) : undefined,
        challanDate: form.challanDate ? dateInputToIso(form.challanDate) : undefined,
        poDate: form.poDate ? dateInputToIso(form.poDate) : undefined,
      };
      if (isEdit) {
        const updated = await invoiceApi.update(id!, payload);
        setForm({
          ...updated,
          issuedAt: toDateInput(updated.issuedAt),
          dueDate: updated.dueDate ? toDateInput(updated.dueDate) : "",
          challanDate: updated.challanDate ? toDateInput(updated.challanDate) : "",
          poDate: updated.poDate ? toDateInput(updated.poDate) : "",
        });
        toast.success("Invoice updated");
      } else {
        const created = await invoiceApi.create(payload);
        toast.success(`Invoice ${created.invoiceNo} created`);
        navigate(`/invoices/${created.id}/edit`, { replace: true });
      }
    } catch (err) {
      toast.error(getApiError(err, "Failed to save invoice"));
    } finally {
      setSaving(false);
    }
  };

  const handleUploadAttachments = async (files: FileList | null) => {
    if (!id || !files?.length) return;
    try {
      const list = await invoiceApi.uploadAttachments(id, Array.from(files));
      setForm((f) => ({ ...f, attachments: list }));
      toast.success("Attachments uploaded");
    } catch (err) {
      toast.error(getApiError(err, "Upload failed"));
    }
  };

  if (loading) return <Skeleton className="h-[560px]" />;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeader
        backTo="/invoices"
        eyebrow="Invoice Studio"
        title={isEdit ? form.invoiceNo : "New"}
        accent={isEdit ? "" : "Tax Invoice"}
        subtitle="Preserves GSTIN & address snapshots forever with automatic IGST vs CGST+SGST detection."
        actions={
          <>
            {isEdit && (
              <>
                <Button type="button" variant="outline" size="sm" onClick={() => setPdfOpen(true)}>
                  <Eye className="h-3.5 w-3.5" /> PDF
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      const b = await invoiceApi.ewayJson(id!);
                      openBlobDownload(b, `ewaybill_${form.invoiceNo.replace(/\//g, "-")}.json`);
                    } catch (err) {
                      toast.error(getApiError(err));
                    }
                  }}
                >
                  <Download className="h-3.5 w-3.5" /> E-Way
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const cn = await convertApi.invoiceToCreditNote(id!);
                    toast.success(`Created Credit Note ${cn.creditNoteNo}`);
                    navigate(`/credit-notes/${cn.id}/edit`);
                  }}
                >
                  <ReceiptIndianRupee className="h-3.5 w-3.5" /> Credit Note
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const wcc = await convertApi.invoiceToWcc(id!);
                    toast.success(`Created WCC ${wcc.refNo}`);
                    navigate(`/wcc/${wcc.id}/edit`);
                  }}
                >
                  <FileCheck2 className="h-3.5 w-3.5" /> WCC
                </Button>
              </>
            )}
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> {isEdit ? "Save Changes" : "Create Invoice"}
            </Button>
          </>
        }
      />

      <DocumentLineageBar currentType="INVOICE" currentNo={form.invoiceNo} sourceRef={form.sourceRef} convertedTo={form.convertedTo} />

      <div className="glass-panel rounded-none p-6">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="studio-label">Invoice No</label>
            <input className="studio-input font-mono" value={form.invoiceNo} onChange={(e) => setForm({ ...form, invoiceNo: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Issue Date</label>
            <input type="date" className="studio-input font-mono" value={form.issuedAt} onChange={(e) => setForm({ ...form, issuedAt: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Due Date</label>
            <input type="date" className="studio-input font-mono" value={form.dueDate || ""} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Status</label>
            <select className="studio-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Invoice["status"] })}>
              {["DRAFT", "PENDING", "UNPAID", "PARTIAL", "PAID"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="studio-label">PO Number</label>
            <input className="studio-input font-mono" value={form.poNumber || ""} onChange={(e) => setForm({ ...form, poNumber: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">PO Date</label>
            <input type="date" className="studio-input font-mono" value={form.poDate || ""} onChange={(e) => setForm({ ...form, poDate: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Challan No</label>
            <input className="studio-input font-mono" value={form.challanNo || ""} onChange={(e) => setForm({ ...form, challanNo: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Challan Date</label>
            <input type="date" className="studio-input font-mono" value={form.challanDate || ""} onChange={(e) => setForm({ ...form, challanDate: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Transport Mode</label>
            <select className="studio-input" value={form.transportMode || "Road"} onChange={(e) => setForm({ ...form, transportMode: e.target.value })}>
              {TRANSPORT_MODES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="studio-label">E-Way Bill No</label>
            <input className="studio-input font-mono" value={form.ewayBillNo || ""} onChange={(e) => setForm({ ...form, ewayBillNo: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Amount Paid (₹)</label>
            <input
              type="number"
              step="0.01"
              className="studio-input font-mono tabular"
              value={form.amountPaid ?? 0}
              onChange={(e) => setForm({ ...form, amountPaid: parseFloat(e.target.value) || 0 })}
            />
          </div>
        </div>
      </div>

      {/* Client Snapshot */}
      <div className="glass-panel rounded-none p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-ivory">Billing &amp; Shipping Snapshot</h3>
          {form.clientId && (
            <Button type="button" variant="ghost" size="sm" onClick={() => applyClient(form.clientId)}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh from Client
            </Button>
          )}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="studio-label">Client</label>
            <select className="studio-input" value={form.clientId} onChange={(e) => applyClient(e.target.value)}>
              <option value="">Choose client…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="studio-label">GSTIN Override</label>
            <input className="studio-input font-mono uppercase" value={form.clientGst || ""} onChange={(e) => setForm({ ...form, clientGst: e.target.value.toUpperCase() })} />
          </div>
          <div>
            <label className="studio-label">State</label>
            <select
              className="studio-input"
              value={form.clientState || "Maharashtra"}
              onChange={(e) => {
                const st = INDIAN_STATES.find((s) => s.name === e.target.value);
                setForm({ ...form, clientState: e.target.value, clientStateCode: st?.code || form.clientStateCode });
              }}
            >
              {INDIAN_STATES.map((s) => (
                <option key={s.code} value={s.name}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="studio-label">Billing Address</label>
            <textarea rows={2} className="studio-input" value={form.billingAddress || ""} onChange={(e) => setForm({ ...form, billingAddress: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Pincode</label>
            <input className="studio-input font-mono" value={form.clientPincode || ""} onChange={(e) => setForm({ ...form, clientPincode: e.target.value })} />
          </div>
          <div className="md:col-span-3">
            <label className="studio-label">Shipping Address</label>
            <textarea rows={2} className="studio-input" value={form.shippingAddress || ""} onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })} />
          </div>
        </div>
      </div>

      <LineItemsEditor items={form.items} onChange={(items) => setForm({ ...form, items })} />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="glass-panel rounded-none p-6">
            <label className="studio-label">Notes</label>
            <textarea rows={3} className="studio-input" value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          {isEdit && (
            <div className="glass-panel rounded-none p-6">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                  <Paperclip className="h-3.5 w-3.5" /> Attachments ({form.attachments?.length || 0})
                </span>
                <label className="cursor-pointer rounded-lg border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]">
                  Upload
                  <input type="file" multiple className="hidden" onChange={(e) => handleUploadAttachments(e.target.files)} />
                </label>
              </div>
              <div className="space-y-2">
                {(form.attachments || []).map((a) => (
                  <div key={a.filename} className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--bg-2)] px-3 py-2 text-xs">
                    <span className="truncate text-ivory">{a.originalName}</span>
                    <span className="font-mono text-muted">{formatBytes(a.size)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="lg:col-span-5">
          <TaxSummaryCard summary={taxSummary} supplierStateCode={supplierCode} recipientStateCode={recipientCode} />
        </div>
      </div>

      <PdfPreviewDrawer
        open={pdfOpen}
        title={`Invoice ${form.invoiceNo}`}
        filename={`Invoice_${form.invoiceNo.replace(/\//g, "-")}.pdf`}
        loader={id ? () => invoiceApi.pdf(id) : null}
        onClose={() => setPdfOpen(false)}
      />
    </form>
  );
}
