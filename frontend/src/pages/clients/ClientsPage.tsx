import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Mail, MapPin, Pencil, Phone, Plus, Search, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { clientApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { INDIAN_STATES } from "@/lib/constants";
import type { Client } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { Button, ConfirmModal, EmptyState, Modal, Skeleton } from "@/components/ui/primitives";

const BLANK: Partial<Client> = {
  name: "",
  email: "",
  phone: "",
  gstin: "",
  address: "",
  shippingAddress: "",
  pincode: "",
  state: "Maharashtra",
  stateCode: "27",
  notes: "",
};

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Partial<Client> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      setClients(await clientApi.list());
    } catch {
      toast.error("Failed to load clients");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.gstin?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q)
    );
  }, [clients, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name?.trim()) return toast.error("Client name is required");
    setSaving(true);
    try {
      if (editing.id) {
        await clientApi.update(editing.id, editing);
        toast.success("Client updated");
      } else {
        await clientApi.create(editing);
        toast.success("Client added");
      }
      setEditing(null);
      load();
    } catch (err) {
      toast.error(getApiError(err, "Failed to save client"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await clientApi.delete(deleteTarget.id);
      toast.success("Client removed");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Directory"
        title="Client"
        accent="Atelier"
        subtitle="Manage billing entities, GST profiles, and jump into 360° document ledgers."
        actions={
          <Button onClick={() => setEditing({ ...BLANK })}>
            <Plus className="h-4 w-4" /> Add Client
          </Button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          className="studio-input pl-10"
          placeholder="Search by name, GSTIN, email, phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No clients found"
          description="Add your first client to start building estimates, challans, and GST invoices."
          action={
            <Button onClick={() => setEditing({ ...BLANK })}>
              <Plus className="h-4 w-4" /> Add Client
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => (
            <SpotlightCard key={c.id} className="group flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-2xl font-extrabold uppercase tracking-tight text-ivory">{c.name}</h3>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--accent)]">{c.gstin || "UNREGISTERED"}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setEditing(c)}
                      className="rounded-lg p-1.5 text-stone transition hover:bg-[var(--bg-2)] hover:text-ivory"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(c)}
                      className="rounded-lg p-1.5 text-stone transition hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-stone">
                  {c.email && (
                    <p className="flex items-center gap-2 truncate">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-muted" /> {c.email}
                    </p>
                  )}
                  {c.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-muted" /> {c.phone}
                    </p>
                  )}
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
                    <span className="line-clamp-2">
                      {c.state || "Maharashtra"} ({c.stateCode || "27"})
                      {c.pincode ? ` · ${c.pincode}` : ""}
                    </span>
                  </p>
                </div>
              </div>

              <button
                onClick={() => navigate(`/clients/${c.id}`)}
                className="mt-5 flex w-full items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--bg-2)] px-3.5 py-2 text-xs font-medium text-ivory transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
              >
                Open 360° Profile
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" />
              </button>
            </SpotlightCard>
          ))}
        </div>
      )}

      {/* Client Editor Modal */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit Client" : "New Client"}
        subtitle="Changes never overwrite historical issued document snapshots."
        maxWidth="max-w-2xl"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="studio-label">Company / Client Name *</label>
                <input
                  className="studio-input"
                  value={editing.name || ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div>
                <label className="studio-label">GSTIN</label>
                <input
                  className="studio-input font-mono uppercase"
                  placeholder="27XXXXX0000X1Z5"
                  value={editing.gstin || ""}
                  onChange={(e) => {
                    const gstin = e.target.value.toUpperCase();
                    const prefix = gstin.slice(0, 2);
                    const matched = INDIAN_STATES.find((s) => s.code === prefix);
                    setEditing({
                      ...editing,
                      gstin,
                      ...(matched ? { state: matched.name, stateCode: matched.code } : {}),
                    });
                  }}
                />
              </div>
              <div>
                <label className="studio-label">State</label>
                <select
                  className="studio-input"
                  value={editing.state || "Maharashtra"}
                  onChange={(e) => {
                    const s = INDIAN_STATES.find((x) => x.name === e.target.value);
                    setEditing({ ...editing, state: e.target.value, stateCode: s?.code || editing.stateCode });
                  }}
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.name}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="studio-label">Email</label>
                <input
                  type="email"
                  className="studio-input"
                  value={editing.email || ""}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                />
              </div>
              <div>
                <label className="studio-label">Phone</label>
                <input
                  className="studio-input font-mono"
                  value={editing.phone || ""}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="studio-label">Billing Address</label>
                <textarea
                  rows={2}
                  className="studio-input"
                  value={editing.address || ""}
                  onChange={(e) => setEditing({ ...editing, address: e.target.value })}
                />
              </div>
              <div>
                <label className="studio-label">Shipping Address (optional)</label>
                <textarea
                  rows={2}
                  className="studio-input"
                  value={editing.shippingAddress || ""}
                  onChange={(e) => setEditing({ ...editing, shippingAddress: e.target.value })}
                />
              </div>
              <div>
                <label className="studio-label">Pincode</label>
                <input
                  className="studio-input font-mono"
                  value={editing.pincode || ""}
                  onChange={(e) => setEditing({ ...editing, pincode: e.target.value })}
                />
                <label className="studio-label mt-3">Notes</label>
                <input
                  className="studio-input"
                  value={editing.notes || ""}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {editing.id ? "Save Changes" : "Create Client"}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete client?"
        description={`Remove "${deleteTarget?.name}" from the directory? Existing documents will keep their snapshot data.`}
      />
    </div>
  );
}
