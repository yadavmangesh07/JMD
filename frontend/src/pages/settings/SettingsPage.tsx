import { useEffect, useState } from "react";
import { Building2, Image as ImageIcon, Landmark, Lock, Plus, Save, Trash2, UserCog, Users } from "lucide-react";
import { toast } from "sonner";
import { authApi, companyApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { INDIAN_STATES } from "@/lib/constants";
import type { AuthUser, CompanyProfile } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { Button, Modal, Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

type Tab = "company" | "bank" | "branding" | "team" | "account";

export default function SettingsPage() {
  const user = authApi.currentUser();
  const isAdmin = user?.role === "ADMIN";
  const [tab, setTab] = useState<Tab>("company");
  const [profile, setProfile] = useState<CompanyProfile>({ companyName: "", address: "" });
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newUser, setNewUser] = useState({ username: "", password: "", role: "USER" });
  const [accountForm, setAccountForm] = useState({ username: user?.username || "", currentPassword: "", newPassword: "" });

  const [confirmPwdOpen, setConfirmPwdOpen] = useState(false);
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pendingAction, setPendingAction] = useState<null | { type: "SAVE_COMPANY" } | { type: "DELETE_USER"; id: string; username: string }>(null);

  const load = async () => {
    setLoading(true);
    try {
      const comp = await companyApi.get();
      setProfile(comp);
      if (isAdmin) {
        setUsers(await authApi.listUsers());
      }
    } catch {
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const requestConfirm = (action: typeof pendingAction) => {
    setPendingAction(action);
    setConfirmPwd("");
    setConfirmPwdOpen(true);
  };

  const executeConfirmed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAction || !confirmPwd) return;
    setSaving(true);
    try {
      await authApi.verifyPassword(confirmPwd);
      if (pendingAction.type === "SAVE_COMPANY") {
        await companyApi.save(profile);
        toast.success("Company profile updated");
      } else if (pendingAction.type === "DELETE_USER") {
        await authApi.deleteUser(pendingAction.id);
        toast.success(`Removed ${pendingAction.username}`);
        setUsers(await authApi.listUsers());
      }
      setConfirmPwdOpen(false);
      setPendingAction(null);
    } catch (err) {
      toast.error(getApiError(err, "Password verification failed"));
    } finally {
      setSaving(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authApi.register(newUser);
      toast.success(`Created ${newUser.username}`);
      setNewUser({ username: "", password: "", role: "USER" });
      setUsers(await authApi.listUsers());
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authApi.updateMe(accountForm);
      toast.success("Account updated");
      setAccountForm((f) => ({ ...f, currentPassword: "", newPassword: "" }));
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const tabs: { key: Tab; label: string; icon: any; adminOnly?: boolean }[] = [
    { key: "company", label: "Company", icon: Building2 },
    { key: "bank", label: "Bank", icon: Landmark },
    { key: "branding", label: "Branding", icon: ImageIcon },
    { key: "team", label: "Team RBAC", icon: Users, adminOnly: true },
    { key: "account", label: "My Account", icon: UserCog },
  ];

  if (loading) return <Skeleton className="h-[480px]" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Configuration"
        title="Studio"
        accent="Settings"
        subtitle="Manage GST supplier identity, bank details, branding assets, and role-based team access."
      />

      <div className="flex flex-wrap gap-2">
        {tabs
          .filter((t) => !t.adminOnly || isAdmin)
          .map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium transition",
                  tab === t.key ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]" : "border-[var(--line)] bg-[var(--bg)]/80 text-stone hover:text-ivory"
                )}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
      </div>

      {tab === "company" && (
        <SpotlightCard className="p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="studio-label">Company Name</label>
              <input disabled={!isAdmin} className="studio-input" value={profile.companyName || ""} onChange={(e) => setProfile({ ...profile, companyName: e.target.value })} />
            </div>
            <div>
              <label className="studio-label">GSTIN</label>
              <input disabled={!isAdmin} className="studio-input font-mono uppercase" value={profile.gstin || ""} onChange={(e) => setProfile({ ...profile, gstin: e.target.value.toUpperCase() })} />
            </div>
            <div>
              <label className="studio-label">Udyam Reg No</label>
              <input disabled={!isAdmin} className="studio-input font-mono" value={profile.udyamRegNo || ""} onChange={(e) => setProfile({ ...profile, udyamRegNo: e.target.value })} />
            </div>
            <div>
              <label className="studio-label">Supplier State</label>
              <select
                disabled={!isAdmin}
                className="studio-input"
                value={profile.state || "Maharashtra"}
                onChange={(e) => {
                  const s = INDIAN_STATES.find((x) => x.name === e.target.value);
                  setProfile({ ...profile, state: e.target.value, stateCode: s?.code || profile.stateCode });
                }}
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.name}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="studio-label">Primary Phone</label>
              <input disabled={!isAdmin} className="studio-input font-mono" value={profile.phone || ""} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </div>
            <div>
              <label className="studio-label">Primary Email</label>
              <input disabled={!isAdmin} className="studio-input" value={profile.email || ""} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="studio-label">Registered Address</label>
              <textarea disabled={!isAdmin} rows={2} className="studio-input" value={profile.address || ""} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
            </div>
            <div>
              <label className="studio-label">Pincode</label>
              <input disabled={!isAdmin} className="studio-input font-mono" value={profile.pincode || ""} onChange={(e) => setProfile({ ...profile, pincode: e.target.value })} />
            </div>
          </div>
          {isAdmin && (
            <div className="mt-6 flex justify-end">
              <Button onClick={() => requestConfirm({ type: "SAVE_COMPANY" })}>
                <Save className="h-4 w-4" /> Save Profile
              </Button>
            </div>
          )}
        </SpotlightCard>
      )}

      {tab === "bank" && (
        <SpotlightCard className="p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="studio-label">Bank Name</label>
              <input disabled={!isAdmin} className="studio-input" value={profile.bankName || ""} onChange={(e) => setProfile({ ...profile, bankName: e.target.value })} />
            </div>
            <div>
              <label className="studio-label">Account Name</label>
              <input disabled={!isAdmin} className="studio-input" value={profile.accountName || ""} onChange={(e) => setProfile({ ...profile, accountName: e.target.value })} />
            </div>
            <div>
              <label className="studio-label">Account Number</label>
              <input disabled={!isAdmin} className="studio-input font-mono" value={profile.accountNumber || ""} onChange={(e) => setProfile({ ...profile, accountNumber: e.target.value })} />
            </div>
            <div>
              <label className="studio-label">IFSC Code</label>
              <input disabled={!isAdmin} className="studio-input font-mono uppercase" value={profile.ifscCode || ""} onChange={(e) => setProfile({ ...profile, ifscCode: e.target.value.toUpperCase() })} />
            </div>
            <div className="md:col-span-2">
              <label className="studio-label">Branch</label>
              <input disabled={!isAdmin} className="studio-input" value={profile.branch || ""} onChange={(e) => setProfile({ ...profile, branch: e.target.value })} />
            </div>
          </div>
          {isAdmin && (
            <div className="mt-6 flex justify-end">
              <Button onClick={() => requestConfirm({ type: "SAVE_COMPANY" })}>
                <Save className="h-4 w-4" /> Save Bank Details
              </Button>
            </div>
          )}
        </SpotlightCard>
      )}

      {tab === "branding" && (
        <SpotlightCard className="grid gap-6 p-6 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label className="studio-label">Logo URL (used in header &amp; PDFs)</label>
              <input disabled={!isAdmin} className="studio-input font-mono text-xs" value={profile.logoUrl || ""} onChange={(e) => setProfile({ ...profile, logoUrl: e.target.value })} placeholder="https://res.cloudinary.com/..." />
            </div>
            <div className="flex h-36 items-center justify-center rounded-none border border-dashed border-[var(--line-strong)] bg-[var(--bg)]/60 p-4">
              <img src={profile.logoUrl || "/logo.png"} alt="Logo preview" className="max-h-24 object-contain" />
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="studio-label">Authorized Signature URL (rendered on PDFs)</label>
              <input disabled={!isAdmin} className="studio-input font-mono text-xs" value={profile.signatureUrl || ""} onChange={(e) => setProfile({ ...profile, signatureUrl: e.target.value })} placeholder="https://res.cloudinary.com/..." />
            </div>
            <div className="flex h-36 items-center justify-center rounded-none border border-dashed border-[var(--line-strong)] bg-[var(--bg)]/60 p-4">
              {profile.signatureUrl ? (
                <img src={profile.signatureUrl} alt="Signature preview" className="max-h-20 object-contain" />
              ) : (
                <span className="text-xs text-muted">No signature image configured</span>
              )}
            </div>
          </div>
          {isAdmin && (
            <div className="flex justify-end md:col-span-2">
              <Button onClick={() => requestConfirm({ type: "SAVE_COMPANY" })}>
                <Save className="h-4 w-4" /> Save Branding
              </Button>
            </div>
          )}
        </SpotlightCard>
      )}

      {tab === "team" && isAdmin && (
        <div className="grid gap-5 lg:grid-cols-12">
          <SpotlightCard className="p-6 lg:col-span-5">
            <h3 className="mb-4 font-display text-xl font-extrabold uppercase tracking-tight text-ivory">Add Team Member</h3>
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="studio-label">Username</label>
                <input className="studio-input" value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} />
              </div>
              <div>
                <label className="studio-label">Password (min 6 chars)</label>
                <input type="password" className="studio-input" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
              </div>
              <div>
                <label className="studio-label">Role</label>
                <select className="studio-input" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
                  <option value="USER">USER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              <Button type="submit" className="w-full">
                <Plus className="h-4 w-4" /> Provision User
              </Button>
            </form>
          </SpotlightCard>

          <SpotlightCard className="overflow-x-auto lg:col-span-7">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-[10px] font-mono-tech font-semibold uppercase tracking-[0.16em] text-[var(--fg-3)]">
                  <th className="px-5 py-3">Username</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Created By</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 font-medium text-ivory">{u.username}</td>
                    <td className="px-5 py-3 font-mono text-xs text-[var(--accent)]">{u.role}</td>
                    <td className="px-5 py-3 text-xs text-stone">{u.createdBy || "SYSTEM"}</td>
                    <td className="px-5 py-3 text-right">
                      {u.username !== user?.username && (
                        <button
                          onClick={() => u.id && requestConfirm({ type: "DELETE_USER", id: u.id, username: u.username })}
                          className="rounded-lg p-1.5 text-stone hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </SpotlightCard>
        </div>
      )}

      {tab === "account" && (
        <SpotlightCard className="max-w-lg p-6">
          <form onSubmit={handleUpdateAccount} className="space-y-4">
            <div>
              <label className="studio-label">Username</label>
              <input className="studio-input" value={accountForm.username} onChange={(e) => setAccountForm({ ...accountForm, username: e.target.value })} />
            </div>
            <div>
              <label className="studio-label">Current Password *</label>
              <input type="password" className="studio-input" value={accountForm.currentPassword} onChange={(e) => setAccountForm({ ...accountForm, currentPassword: e.target.value })} />
            </div>
            <div>
              <label className="studio-label">New Password (optional)</label>
              <input type="password" className="studio-input" value={accountForm.newPassword} onChange={(e) => setAccountForm({ ...accountForm, newPassword: e.target.value })} />
            </div>
            <Button type="submit">
              <Save className="h-4 w-4" /> Update Account
            </Button>
          </form>
        </SpotlightCard>
      )}

      <Modal open={confirmPwdOpen} onClose={() => setConfirmPwdOpen(false)} title="Security Verification" subtitle="Enter your password to confirm this protected action." maxWidth="max-w-sm">
        <form onSubmit={executeConfirmed} className="space-y-4">
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input autoFocus type="password" className="studio-input pl-10" placeholder="Current password" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setConfirmPwdOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Confirm</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
