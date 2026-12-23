import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Eye, FileText, RefreshCw, Save, Truck } from "lucide-react";
import { toast } from "sonner";
import { clientApi, companyApi, convertApi, estimateApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { dateInputToIso, toDateInput } from "@/lib/format";
import { calculateTax, resolveStateCode } from "@/lib/tax";
import { INDIAN_STATES } from "@/lib/constants";
import type { Client, Estimate } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { DocumentLineageBar } from "@/components/studio/DocumentLineageBar";
import { PdfPreviewDrawer } from "@/components/studio/PdfPreviewDrawer";
import { LineItemsEditor } from "@/components/documents/LineItemsEditor";
import { TaxSummaryCard } from "@/components/documents/TaxSummaryCard";
import { Button, Skeleton } from "@/components/ui/primitives";

export default function EstimateFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [supplierCode, setSupplierCode] = useState("27");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);

  const [form, setForm] = useState<Estimate>({
    estimateNo: "",
    estimateDate: toDateInput(),
    validUntil: "",
    clientId: "",
    clientName: "",
    billingAddress: "",
    shippingAddress: "",
    clientGst: "",
    clientState: "Maharashtra",
    clientStateCode: "27",
    attention: "",
    subject: "",
    notes: "",
    status: "DRAFT",
    items: [{ description: "", hsnCode: "", uom: "SQFT", qty: 1, rate: 0, taxRate: 18 }],
  });

  useEffect(() => {
    Promise.all([
      clientApi.list(),
      companyApi.get().catch(() => null),
      isEdit ? estimateApi.get(id!) : estimateApi.nextNumber(),
    ])
      .then(([cls, comp, docOrNext]) => {
        setClients(cls);
        if (comp) setSupplierCode(resolveStateCode(comp.stateCode, comp.gstin, "27"));
        if (isEdit) {
          const est = docOrNext as Estimate;
          setForm({
            ...est,
            estimateDate: toDateInput(est.estimateDate),
            validUntil: est.validUntil ? toDateInput(est.validUntil) : "",
            items: est.items?.length ? est.items : [{ description: "", hsnCode: "", uom: "SQFT", qty: 1, rate: 0, taxRate: 18 }],
          });
        } else {
          setForm((f) => ({ ...f, estimateNo: String(docOrNext || "") }));
        }
      })
      .catch(() => toast.error("Failed to load estimate form"))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const applyClient = (clientId: string) => {
    const c = clients.find((x) => x.id === clientId);
    if (!c) return;
    setForm((f) => ({
      ...f,
      clientId: c.id,
      clientName: c.name,
      billingAddress: c.address || "",
      shippingAddress: c.shippingAddress || c.address || "",
      clientGst: c.gstin || "",
      clientState: c.state || "Maharashtra",
      clientStateCode: resolveStateCode(c.stateCode, c.gstin, supplierCode),
    }));
  };

  const recipientCode = resolveStateCode(form.clientStateCode, form.clientGst, supplierCode);
  const taxSummary = useMemo(
    () => calculateTax(form.items, supplierCode, recipientCode),
    [form.items, supplierCode, recipientCode]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName.trim()) return toast.error("Select or enter a client");
    setSaving(true);
    try {
      const payload: Partial<Estimate> = {
        ...form,
        estimateDate: dateInputToIso(form.estimateDate),
        validUntil: form.validUntil ? dateInputToIso(form.validUntil) : undefined,
      };
      if (isEdit) {
        const updated = await estimateApi.update(id!, payload);
        setForm({ ...updated, estimateDate: toDateInput(updated.estimateDate), validUntil: updated.validUntil ? toDateInput(updated.validUntil) : "" });
        toast.success("Estimate updated");
      } else {
        const created = await estimateApi.create(payload);
        toast.success(`Estimate ${created.estimateNo} created`);
        navigate(`/estimates/${created.id}/edit`, { replace: true });
      }
    } catch (err) {
      toast.error(getApiError(err, "Failed to save estimate"));
    } finally {
      setSaving(false);
    }
  };

  const convert = async (to: "challan" | "invoice") => {
    if (!id) return;
    try {
      if (to === "challan") {
        const ch = await convertApi.estimateToChallan(id);
        toast.success(`Converted to Challan ${ch.challanNo}`);
        navigate(`/challans/${ch.id}/edit`);
      } else {
        const inv = await convertApi.estimateToInvoice(id);
        toast.success(`Converted to Invoice ${inv.invoiceNo}`);
        navigate(`/invoices/${inv.id}/edit`);
      }
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  if (loading) return <Skeleton className="h-[520px]" />;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeader
        backTo="/estimates"
        eyebrow="Estimate Editor"
        title={isEdit ? form.estimateNo : "New"}
        accent={isEdit ? "" : "Estimate"}
        subtitle="Immutable snapshot pricing — auto-detects intra-state vs inter-state GST."
        actions={
          <>
            {isEdit && (
              <>
                <Button type="button" variant="outline" size="sm" onClick={() => setPdfOpen(true)}>
                  <Eye className="h-3.5 w-3.5" /> PDF
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => convert("challan")}>
                  <Truck className="h-3.5 w-3.5" /> To Challan
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => convert("invoice")}>
                  <FileText className="h-3.5 w-3.5" /> To Invoice
                </Button>
              </>
            )}
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> {isEdit ? "Save Changes" : "Create Estimate"}
            </Button>
          </>
        }
      />

      <DocumentLineageBar currentType="ESTIMATE" currentNo={form.estimateNo} convertedTo={form.convertedTo} />

      <div className="glass-panel rounded-none p-6">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="studio-label">Estimate No</label>
            <input
              className="studio-input font-mono"
              value={form.estimateNo}
              onChange={(e) => setForm({ ...form, estimateNo: e.target.value })}
            />
          </div>
          <div>
            <label className="studio-label">Estimate Date</label>
            <input
              type="date"
              className="studio-input font-mono"
              value={form.estimateDate}
              onChange={(e) => setForm({ ...form, estimateDate: e.target.value })}
            />
          </div>
          <div>
            <label className="studio-label">Valid Until</label>
            <input
              type="date"
              className="studio-input font-mono"
              value={form.validUntil || ""}
              onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
            />
          </div>
          <div>
            <label className="studio-label">Status</label>
            <select
              className="studio-input"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as Estimate["status"] })}
            >
              {["DRAFT", "SENT", "APPROVED", "REJECTED", "CONVERTED"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Client Snapshot */}
      <div className="glass-panel rounded-none p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-ivory">Client Snapshot</h3>
          {form.clientId && (
            <Button type="button" variant="ghost" size="sm" onClick={() => applyClient(form.clientId)}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh from Client
            </Button>
          )}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="studio-label">Select Client</label>
            <select
              className="studio-input"
              value={form.clientId}
              onChange={(e) => applyClient(e.target.value)}
            >
              <option value="">Choose client…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="studio-label">GSTIN Override</label>
            <input
              className="studio-input font-mono uppercase"
              value={form.clientGst || ""}
              onChange={(e) => setForm({ ...form, clientGst: e.target.value.toUpperCase() })}
            />
          </div>
          <div>
            <label className="studio-label">Place of Supply</label>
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
            <label className="studio-label">Project / Subject</label>
            <input
              className="studio-input"
              placeholder="e.g. Store Signage Fabrication — Nykaa Luxe"
              value={form.subject || ""}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
          </div>
          <div>
            <label className="studio-label">Attention</label>
            <input
              className="studio-input"
              value={form.attention || ""}
              onChange={(e) => setForm({ ...form, attention: e.target.value })}
            />
          </div>
          <div className="md:col-span-3">
            <label className="studio-label">Billing Address</label>
            <textarea
              rows={2}
              className="studio-input"
              value={form.billingAddress || ""}
              onChange={(e) => setForm({ ...form, billingAddress: e.target.value })}
            />
          </div>
        </div>
      </div>

      <LineItemsEditor items={form.items} onChange={(items) => setForm({ ...form, items })} />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="glass-panel rounded-none p-6 lg:col-span-7">
          <label className="studio-label">Terms &amp; Notes</label>
          <textarea
            rows={5}
            className="studio-input"
            placeholder="Delivery timeline, validity, payment terms…"
            value={form.notes || ""}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </div>
        <div className="lg:col-span-5">
          <TaxSummaryCard summary={taxSummary} supplierStateCode={supplierCode} recipientStateCode={recipientCode} />
        </div>
      </div>

      <PdfPreviewDrawer
        open={pdfOpen}
        title={`Estimate ${form.estimateNo}`}
        filename={`Estimate_${form.estimateNo.replace(/\//g, "-")}.pdf`}
        loader={id ? () => estimateApi.pdf(id) : null}
        onClose={() => setPdfOpen(false)}
      />
    </form>
  );
}
