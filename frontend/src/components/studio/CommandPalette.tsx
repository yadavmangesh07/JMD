import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calculator,
  FileCheck2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Plus,
  ReceiptIndianRupee,
  Search,
  Settings,
  ShoppingCart,
  Truck,
  Users,
} from "lucide-react";

const ACTIONS = [
  { group: "Navigate", label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { group: "Navigate", label: "Clients Directory", path: "/clients", icon: Users },
  { group: "Navigate", label: "Estimates & Quotations", path: "/estimates", icon: Calculator },
  { group: "Navigate", label: "Delivery Challans", path: "/challans", icon: Truck },
  { group: "Navigate", label: "Tax Invoices", path: "/invoices", icon: FileText },
  { group: "Navigate", label: "Credit Notes", path: "/credit-notes", icon: ReceiptIndianRupee },
  { group: "Navigate", label: "Work Completion Certificates", path: "/wcc", icon: FileCheck2 },
  { group: "Navigate", label: "Vendor Purchases", path: "/purchases", icon: ShoppingCart },
  { group: "Navigate", label: "Project Vault", path: "/files", icon: FolderOpen },
  { group: "Navigate", label: "Studio Settings", path: "/settings", icon: Settings },
  { group: "Create", label: "New Estimate", path: "/estimates/new", icon: Plus },
  { group: "Create", label: "New Delivery Challan", path: "/challans/new", icon: Plus },
  { group: "Create", label: "New Tax Invoice", path: "/invoices/new", icon: Plus },
  { group: "Create", label: "New Credit Note", path: "/credit-notes/new", icon: Plus },
  { group: "Create", label: "New Work Certificate (WCC)", path: "/wcc/new", icon: Plus },
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ACTIONS;
    return ACTIONS.filter((a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q));
  }, [query]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[14vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="brk relative z-10 w-full max-w-xl overflow-hidden border border-[var(--line-strong)] bg-[var(--surface)] shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3.5">
              <Search className="h-4 w-4 text-[var(--accent)]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a screen or create a document…"
                className="w-full bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--fg-3)] outline-none"
              />
              <kbd className="font-mono-tech border border-[var(--line)] px-1.5 py-0.5 text-[10px] text-[var(--fg-2)]">
                ESC
              </kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-[var(--fg-3)]">No matching commands</div>
              ) : (
                filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      onClick={() => {
                        navigate(item.path);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm text-[var(--fg)] transition hover:bg-[var(--bg-2)]"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center border border-[var(--line)] bg-[var(--bg)] text-[var(--accent)]">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        {item.label}
                      </span>
                      <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--fg-3)]">
                        {item.group}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
