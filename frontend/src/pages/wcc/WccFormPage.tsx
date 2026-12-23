import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Eye, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { clientApi, wccApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { dateInputToIso, toDateInput } from "@/lib/format";
import type { Client, WorkCompletionCertificate } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { DocumentLineageBar } from "@/components/studio/DocumentLineageBar";
import { PdfPreviewDrawer } from "@/components/studio/PdfPreviewDrawer";
import { Button, Skeleton } from "@/components/ui/primitives";

export default function WccFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);

  const [form, setForm] = useState<WorkCompletionCertificate>({
    refNo: "",
    certificateDate: toDateInput(),
    storeName: "",
    projectLocation: "",
    poNo: "",
    poDate: "",
    gstin: "",
    remarks: "",
    clientId: "",
    clientName: "",
    companyName: "JMD DÉCOR",
    items: [{ srNo: "1", activity: "", qty: "" }],
  });

  useEffect(() => {
    Promise.all([clientApi.list(), isEdit ? wccApi.get(id!) : wccApi.nextNumber()])
      .then(([cls, docOrNext]) => {
        setClients(cls);
        if (isEdit) {
          // NEVER overwrite saved historical snapshot fields on edit!
          const w = docOrNext as WorkCompletionCertificate;
          setForm({
            ...w,
            certificateDate: toDateInput(w.certificateDate),
            poDate: w.poDate ? toDateInput(w.poDate) : "",
            items: w.items?.length ? w.items : [{ srNo: "1", activity: "", qty: "" }],
          });
        } else {
          setForm((f) => ({ ...f, refNo: String(docOrNext || "") }));
        }
      })
      .catch(() => toast.error("Failed to load WCC"))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const applyClient = (clientId: string) => {
    const c = clients.find((x) => x.id === clientId);
    if (!c) return;
    setForm((f) => ({
      ...f,
      clientId: c.id,
      clientName: c.name,
      storeName: c.name,
      gstin: c.gstin || "",
      projectLocation: [c.address, c.state, c.pincode].filter(Boolean).join(", "),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.storeName.trim()) return toast.error("Store / Client name is required");
    setSaving(true);
    try {
      const payload: Partial<WorkCompletionCertificate> = {
        ...form,
        certificateDate: dateInputToIso(form.certificateDate),
        poDate: form.poDate ? dateInputToIso(form.poDate) : undefined,
      };
      if (isEdit) {
        const updated = await wccApi.update(id!, payload);
        setForm({ ...updated, certificateDate: toDateInput(updated.certificateDate), poDate: updated.poDate ? toDateInput(updated.poDate) : "" });
        toast.success("Certificate updated");
      } else {
        const created = await wccApi.create(payload);
        toast.success(`WCC ${created.refNo} created`);
        navigate(`/wcc/${created.id}/edit`, { replace: true });
      }
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-[460px]" />;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeader
        backTo="/wcc"
        eyebrow="WCC Editor"
        title={isEdit ? form.refNo : "New"}
        accent={isEdit ? "" : "Certificate"}
        subtitle="Historical snapshots remain untouched unless you explicitly refresh from the client record."
        actions={
          <>
            {isEdit && (
              <Button type="button" variant="outline" size="sm" onClick={() => setPdfOpen(true)}>
                <Eye className="h-3.5 w-3.5" /> PDF
              </Button>
            )}
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> {isEdit ? "Save Changes" : "Create WCC"}
            </Button>
          </>
        }
      />

      <DocumentLineageBar currentType="WCC" currentNo={form.refNo} sourceRef={form.sourceRef} />

      <div className="glass-panel rounded-none p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-ivory">Certificate Details</h3>
          {form.clientId && (
            <Button type="button" variant="ghost" size="sm" onClick={() => applyClient(form.clientId!)}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh from Client
            </Button>
          )}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="studio-label">Ref No</label>
            <input className="studio-input font-mono" value={form.refNo} onChange={(e) => setForm({ ...form, refNo: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Certificate Date</label>
            <input type="date" className="studio-input font-mono" value={form.certificateDate} onChange={(e) => setForm({ ...form, certificateDate: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">Link Client</label>
            <select className="studio-input" value={form.clientId || ""} onChange={(e) => applyClient(e.target.value)}>
              <option value="">Choose client…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="studio-label">Store / Client Name</label>
            <input className="studio-input" value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value, clientName: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">PO Number</label>
            <input className="studio-input font-mono" value={form.poNo || ""} onChange={(e) => setForm({ ...form, poNo: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">PO Date</label>
            <input type="date" className="studio-input font-mono" value={form.poDate || ""} onChange={(e) => setForm({ ...form, poDate: e.target.value })} />
          </div>
          <div>
            <label className="studio-label">GSTIN</label>
            <input className="studio-input font-mono uppercase" value={form.gstin || ""} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} />
          </div>
          <div className="md:col-span-2">
            <label className="studio-label">Project Location</label>
            <input className="studio-input" value={form.projectLocation || ""} onChange={(e) => setForm({ ...form, projectLocation: e.target.value })} />
          </div>
        </div>
      </div>

      {/* Activities */}
      <div className="glass-panel rounded-none p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-ivory">Completed Activities</h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setForm((f) => ({
                ...f,
                items: [...f.items, { srNo: String(f.items.length + 1), activity: "", qty: "" }],
              }))
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add Row
          </Button>
        </div>
        <div className="space-y-3">
          {form.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-3">
              <input
                className="studio-input col-span-2 font-mono sm:col-span-1"
                value={item.srNo}
                onChange={(e) => {
                  const next = form.items.map((x, i) => (i === idx ? { ...x, srNo: e.target.value } : x));
                  setForm({ ...form, items: next });
                }}
              />
              <input
                className="studio-input col-span-7 sm:col-span-8"
                placeholder="Activity / scope completed"
                value={item.activity}
                onChange={(e) => {
                  const next = form.items.map((x, i) => (i === idx ? { ...x, activity: e.target.value } : x));
                  setForm({ ...form, items: next });
                }}
              />
              <input
                className="studio-input col-span-2 font-mono"
                placeholder="Qty / Unit"
                value={item.qty}
                onChange={(e) => {
                  const next = form.items.map((x, i) => (i === idx ? { ...x, qty: e.target.value } : x));
                  setForm({ ...form, items: next });
                }}
              />
              <button
                type="button"
                disabled={form.items.length <= 1}
                onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}
                className="col-span-1 flex items-center justify-center rounded-xl border border-[var(--line)] text-muted hover:text-rose-600 dark:hover:text-rose-300 disabled:opacity-30"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="glass-panel rounded-none p-6">
        <label className="studio-label">Remarks</label>
        <textarea rows={2} className="studio-input" value={form.remarks || ""} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
      </div>

      <PdfPreviewDrawer
        open={pdfOpen}
        title={`WCC ${form.refNo}`}
        filename={`WCC_${form.refNo.replace(/\//g, "-")}.pdf`}
        loader={id ? () => wccApi.pdf(id) : null}
        onClose={() => setPdfOpen(false)}
      />
    </form>
  );
}
