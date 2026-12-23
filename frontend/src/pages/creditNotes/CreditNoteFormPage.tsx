import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Eye, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";
import { clientApi, companyApi, creditNoteApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { dateInputToIso, toDateInput } from "@/lib/format";
import { calculateTax, resolveStateCode } from "@/lib/tax";
import { INDIAN_STATES, TRANSPORT_MODES } from "@/lib/constants";
import type { Client, CreditNote } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { DocumentLineageBar } from "@/components/studio/DocumentLineageBar";
import { PdfPreviewDrawer } from "@/components/studio/PdfPreviewDrawer";
import { LineItemsEditor } from "@/components/documents/LineItemsEditor";
import { TaxSummaryCard } from "@/components/documents/TaxSummaryCard";
import { Button, Skeleton } from "@/components/ui/primitives";

export default function CreditNoteFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [supplierCode, setSupplierCode] = useState("27");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);

  const [form, setForm] = useState<CreditNote>({
    creditNoteNo: "",
    creditNoteDate: toDateInput(),
    status: "ISSUED",
    reason: "",
    billReferenceNo: "",
    billReferenceDate: "",
    poNumber: "",
    poDate: "",
    transportMode: "Road",
    ewayBillNo: "",
    scnNo: "",
    clientId: "",
    clientName: "",
    billingAddress: "",
    shippingAddress: "",
    clientGst: "",
    clientState: "Maharashtra",
    clientStateCode: "27",
    items: [{ description: "", hsnCode: "", uom: "SQFT", qty: 1, rate: 0, taxRate: 18 }],
  });

  useEffect(() => {
    Promise.all([
      clientApi.list(),
      companyApi.get().catch(() => null),
      isEdit ? creditNoteApi.get(id!) : creditNoteApi.nextNumber(),
    ])
      .then(([cls, comp, docOrNext]) => {
        setClients(cls);
        if (comp) setSupplierCode(resolveStateCode(comp.stateCode, comp.gstin, "27"));
        if (isEdit) {
          const cn = docOrNext as CreditNote;
          setForm({
            ...cn,
            creditNoteDate: toDateInput(cn.creditNoteDate),
            billReferenceDate: cn.billReferenceDate ? toDateInput(cn.billReferenceDate) : "",
            poDate: cn.poDate ? toDateInput(cn.poDate) : "",
            items: cn.items?.length ? cn.items : [{ description: "", hsnCode: "", uom: "SQFT", qty: 1, rate: 0, taxRate: 18 }],
          });
        } else {
          setForm((f) => ({ ...f, creditNoteNo: String(docOrNext || "") }));
        }
      })
      .catch(() => toast.error("Failed to load credit note"))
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
    if (!form.clientName.trim()) return toast.error("Select a client");
    setSaving(true);
    try {
      const payload: Partial<CreditNote> = {
        ...form,
        creditNoteDate: dateInputToIso(form.creditNoteDate),
        billReferenceDate: form.billReferenceDate ? dateInputToIso(form.billReferenceDate) : undefined,
        poDate: form.poDate ? dateInputToIso(form.poDate) : undefined,
      };
      if (isEdit) {
        const updated = await creditNoteApi.update(id!, payload);
        setForm({
          ...updated,
          creditNoteDate: toDateInput(updated.creditNoteDate),
          billReferenceDate: updated.billReferenceDate ? toDateInput(updated.billReferenceDate) : "",
          poDate: updated.poDate ? toDateInput(updated.poDate) : "",
        });
        toast.success("Credit Note updated");
      } else {
        const created = await creditNoteApi.create(payload);
        toast.success(`Credit Note ${created.creditNoteNo} created`);
        navigate(`/credit-notes/${created.id}/edit`, { replace: true });
      }
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-[520px]" />;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeader
        backTo="/credit-notes"
        eyebrow="Credit Note Studio"
        title={isEdit ? form.creditNoteNo : "New"}
        accent={isEdit ? "" : "Credit Note"}
        subtitle="Dynamic CGST+SGST / IGST breakdown with automatic Indian Rupee & Paise words."
        actions={
          <>
            {isEdit && (
              <Button type="button" variant="outline" size="sm" onClick={() => setPdfOpen(true)}>
                <Eye className="h-3.5 w-3.5" /> PDF
              </Button>
            )}
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> {isEdit ? "Save Changes" : "Create Credit Note"}
            </Button>
          </>
        }
      />

      <DocumentLineageBar currentType="CREDIT_NOTE" currentNo={form.creditNoteNo} sourceRef={form.sourceRef} />

      <div className="glass-panel rounded-none p-6">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="studio-label">Credit Note No</label>
            <input className="studio-input font-mono" value={form.creditNoteNo} onChange={(e) => setForm({ ...form, creditNoteNo: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Date</label>
            <input type="date" className="studio-input font-mono" value={form.creditNoteDate} onChange={(e) => setForm({ ...form, creditNoteDate: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Bill Ref Invoice No</label>
            <input className="studio-input font-mono" value={form.billReferenceNo} onChange={(e) => setForm({ ...form, billReferenceNo: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Bill Ref Date</label>
            <input type="date" className="studio-input font-mono" value={form.billReferenceDate || ""} onChange={(e) => setForm({ ...form, billReferenceDate: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">PO Number</label>
            <input className="studio-input font-mono" value={form.poNumber || ""} onChange={(e) => setForm({ ...form, poNumber: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">SCN No</label>
            <input className="studio-input font-mono" value={form.scnNo || ""} onChange={(e) => setForm({ ...form, scnNo: e.target.value })} />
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
            <label className="studio-label">Status</label>
            <select className="studio-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CreditNote["status"] })}>
              {["DRAFT", "ISSUED", "ADJUSTED"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-none p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-ivory">Client Snapshot</h3>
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
          <div className="md:col-span-3">
            <label className="studio-label">Billing Address</label>
            <textarea rows={2} className="studio-input" value={form.billingAddress || ""} onChange={(e) => setForm({ ...form, billingAddress: e.target.value })} />
          </div>
        </div>
      </div>

      <LineItemsEditor items={form.items} onChange={(items) => setForm({ ...form, items })} />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="glass-panel rounded-none p-6 lg:col-span-7">
          <label className="studio-label">Reason for Credit Note</label>
          <textarea rows={4} className="studio-input" value={form.reason || ""} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        </div>
        <div className="lg:col-span-5">
          <TaxSummaryCard summary={taxSummary} supplierStateCode={supplierCode} recipientStateCode={recipientCode} />
        </div>
      </div>

      <PdfPreviewDrawer
        open={pdfOpen}
        title={`Credit Note ${form.creditNoteNo}`}
        filename={`CreditNote_${form.creditNoteNo.replace(/\//g, "-")}.pdf`}
        loader={id ? () => creditNoteApi.pdf(id) : null}
        onClose={() => setPdfOpen(false)}
      />
    </form>
  );
}
