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
  { group: "Navigate", label: "Project Files Vault", path: "/files", icon: FolderOpen },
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
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-gold/25 bg-[#10121b]/95 shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
              <Search className="h-4 w-4 text-gold" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a screen or create a document…"
                className="w-full bg-transparent text-sm text-ivory placeholder:text-muted outline-none"
              />
              <kbd className="rounded-md border border-white/15 px-1.5 py-0.5 font-mono text-[10px] text-stone">ESC</kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted">No matching commands</div>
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
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-ivory transition hover:bg-gold/10"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-gold">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        {item.label}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-widest text-muted">{item.group}</span>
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
