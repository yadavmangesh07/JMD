import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Eye, FileCheck2, FileText, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";
import { challanApi, clientApi, convertApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { dateInputToIso, toDateInput } from "@/lib/format";
import { INDIAN_STATES, TRANSPORT_MODES } from "@/lib/constants";
import type { Challan, Client } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { DocumentLineageBar } from "@/components/studio/DocumentLineageBar";
import { PdfPreviewDrawer } from "@/components/studio/PdfPreviewDrawer";
import { LineItemsEditor } from "@/components/documents/LineItemsEditor";
import { Button, Skeleton } from "@/components/ui/primitives";

export default function ChallanFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);

  const [form, setForm] = useState<Challan>({
    challanNo: "",
    challanDate: toDateInput(),
    orderNo: "",
    orderDate: "",
    vehicleNo: "",
    transportMode: "Road",
    clientId: "",
    clientName: "",
    clientAddress: "",
    clientGst: "",
    clientState: "Maharashtra",
    clientStateCode: "27",
    contactPerson: "",
    notes: "",
    status: "DISPATCHED",
    items: [{ description: "", size: "", hsnCode: "", uom: "NOS", qty: 1, rate: 0, taxRate: 18 }],
  });

  useEffect(() => {
    Promise.all([clientApi.list(), isEdit ? challanApi.get(id!) : challanApi.nextNumber()])
      .then(([cls, docOrNext]) => {
        setClients(cls);
        if (isEdit) {
          const ch = docOrNext as Challan;
          setForm({
            ...ch,
            challanDate: toDateInput(ch.challanDate),
            orderDate: ch.orderDate ? toDateInput(ch.orderDate) : "",
            items: ch.items?.length ? ch.items : [{ description: "", size: "", hsnCode: "", uom: "NOS", qty: 1, rate: 0, taxRate: 18 }],
          });
        } else {
          setForm((f) => ({ ...f, challanNo: String(docOrNext || "") }));
        }
      })
      .catch(() => toast.error("Failed to load challan"))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const applyClient = (clientId: string) => {
    const c = clients.find((x) => x.id === clientId);
    if (!c) return;
    setForm((f) => ({
      ...f,
      clientId: c.id,
      clientName: c.name,
      clientAddress: c.shippingAddress || c.address || "",
      clientGst: c.gstin || "",
      clientState: c.state || "Maharashtra",
      clientStateCode: c.stateCode || "27",
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName.trim()) return toast.error("Client name is required");
    setSaving(true);
    try {
      const payload: Partial<Challan> = {
        ...form,
        challanDate: dateInputToIso(form.challanDate),
        orderDate: form.orderDate ? dateInputToIso(form.orderDate) : undefined,
      };
      if (isEdit) {
        const updated = await challanApi.update(id!, payload);
        setForm({ ...updated, challanDate: toDateInput(updated.challanDate), orderDate: updated.orderDate ? toDateInput(updated.orderDate) : "" });
        toast.success("Challan updated");
      } else {
        const created = await challanApi.create(payload);
        toast.success(`Challan ${created.challanNo} created`);
        navigate(`/challans/${created.id}/edit`, { replace: true });
      }
    } catch (err) {
      toast.error(getApiError(err, "Failed to save challan"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-[480px]" />;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeader
        backTo="/challans"
        eyebrow="Challan Editor"
        title={isEdit ? form.challanNo : "New"}
        accent={isEdit ? "" : "Challan"}
        subtitle="Dispatch record with immutable consignee snapshot and lineage links."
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
                      const inv = await convertApi.challanToInvoice(id!);
                      toast.success(`Created Invoice ${inv.invoiceNo}`);
                      navigate(`/invoices/${inv.id}/edit`);
                    } catch (err) {
                      toast.error(getApiError(err));
                    }
                  }}
                >
                  <FileText className="h-3.5 w-3.5" /> To Invoice
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      const wcc = await convertApi.challanToWcc(id!);
                      toast.success(`Created WCC ${wcc.refNo}`);
                      navigate(`/wcc/${wcc.id}/edit`);
                    } catch (err) {
                      toast.error(getApiError(err));
                    }
                  }}
                >
                  <FileCheck2 className="h-3.5 w-3.5" /> To WCC
                </Button>
              </>
            )}
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> {isEdit ? "Save Changes" : "Create Challan"}
            </Button>
          </>
        }
      />

      <DocumentLineageBar currentType="CHALLAN" currentNo={form.challanNo} sourceRef={form.sourceRef} convertedTo={form.convertedTo} />

      <div className="glass-panel rounded-none p-6">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="studio-label">Challan No</label>
            <input className="studio-input font-mono" value={form.challanNo} onChange={(e) => setForm({ ...form, challanNo: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Challan Date</label>
            <input type="date" className="studio-input font-mono" value={form.challanDate} onChange={(e) => setForm({ ...form, challanDate: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Order / PO No</label>
            <input className="studio-input font-mono" value={form.orderNo || ""} onChange={(e) => setForm({ ...form, orderNo: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Order Date</label>
            <input type="date" className="studio-input font-mono" value={form.orderDate || ""} onChange={(e) => setForm({ ...form, orderDate: e.target.value })} />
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
            <label className="studio-label">Vehicle No</label>
            <input className="studio-input font-mono uppercase" value={form.vehicleNo || ""} onChange={(e) => setForm({ ...form, vehicleNo: e.target.value.toUpperCase() })} />
          </div>
          <div>
            <label className="studio-label">Status</label>
            <select className="studio-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Challan["status"] })}>
              {["DISPATCHED", "DELIVERED", "INVOICED"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="studio-label">Contact / Site</label>
            <input className="studio-input" value={form.contactPerson || ""} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-none p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-ivory">Consignee Snapshot</h3>
          {form.clientId && (
            <Button type="button" variant="ghost" size="sm" onClick={() => applyClient(form.clientId)}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh from Client
            </Button>
          )}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="studio-label">Select Client</label>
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
            <label className="studio-label">Delivery Address</label>
            <textarea rows={2} className="studio-input" value={form.clientAddress || ""} onChange={(e) => setForm({ ...form, clientAddress: e.target.value })} />
          </div>
        </div>
      </div>

      <LineItemsEditor mode="challan" items={form.items} onChange={(items) => setForm({ ...form, items })} />

      <div className="glass-panel rounded-none p-6">
        <label className="studio-label">Dispatch Notes</label>
        <textarea rows={3} className="studio-input" value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </div>

      <PdfPreviewDrawer
        open={pdfOpen}
        title={`Challan ${form.challanNo}`}
        filename={`Challan_${form.challanNo.replace(/\//g, "-")}.pdf`}
        loader={id ? () => challanApi.pdf(id) : null}
        onClose={() => setPdfOpen(false)}
      />
    </form>
  );
}
