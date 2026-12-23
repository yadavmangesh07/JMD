import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calculator,
  Command,
  FileCheck2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptIndianRupee,
  Settings,
  ShoppingCart,
  Truck,
  Users,
  X,
} from "lucide-react";
import { AmbientBackdrop } from "@/components/studio/AmbientBackdrop";
import { CommandPalette } from "@/components/studio/CommandPalette";
import { authApi, companyApi } from "@/services/apiServices";
import { cn } from "@/lib/utils";
import { ConfirmModal } from "@/components/ui/primitives";

const NAV_GROUPS = [
  {
    title: "Studio",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/clients", label: "Clients", icon: Users },
    ],
  },
  {
    title: "Lifecycle",
    items: [
      { to: "/estimates", label: "Estimates", icon: Calculator },
      { to: "/challans", label: "Delivery Challans", icon: Truck },
      { to: "/invoices", label: "Tax Invoices", icon: FileText },
      { to: "/credit-notes", label: "Credit Notes", icon: ReceiptIndianRupee },
      { to: "/wcc", label: "Certificates (WCC)", icon: FileCheck2 },
    ],
  },
  {
    title: "Ledger & Vault",
    items: [
      { to: "/purchases", label: "Purchases", icon: ShoppingCart },
      { to: "/files", label: "Project Files", icon: FolderOpen },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AppShell() {
  const location = useLocation();
  const [brand, setBrand] = useState({ name: "JMD DÉCOR", logo: "/logo.png" });
  const [cmdOpen, setCmdOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const user = authApi.currentUser();

  useEffect(() => {
    companyApi
      .get()
      .then((c) => setBrand({ name: c.companyName || "JMD DÉCOR", logo: c.logoUrl || "/logo.png" }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const SidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <Link to="/dashboard" className="flex h-20 items-center gap-3 border-b border-white/[0.06] px-6">
        <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-gold/30 bg-gold/10 p-1">
          <img
            src={brand.logo}
            alt={brand.name}
            className="h-full w-full object-contain"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/logo.png";
            }}
          />
        </div>
        <div className="min-w-0">
          <div className="truncate font-display text-sm font-bold tracking-wide text-ivory">{brand.name}</div>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">Studio v2</div>
        </div>
      </Link>

      {/* Navigation */}
      <nav className="flex-1 space-y-7 overflow-y-auto px-3.5 py-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
              {group.title}
            </div>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  location.pathname === item.to ||
                  (item.to !== "/dashboard" && location.pathname.startsWith(`${item.to}/`));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active ? "text-ivory" : "text-stone hover:text-ivory"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebarActivePill"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-xl border border-gold/25 bg-gradient-to-r from-gold/[0.15] to-gold/[0.03]"
                      />
                    )}
                    <Icon className={cn("relative z-10 h-4 w-4 transition", active ? "text-gold" : "text-muted group-hover:text-ivory")} />
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer User Block */}
      <div className="border-t border-white/[0.06] p-4">
        <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ivory">{user?.username || "Operator"}</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-gold">{user?.role || "USER"}</p>
          </div>
          <button
            onClick={() => setLogoutOpen(true)}
            title="Sign out"
            className="rounded-lg p-1.5 text-stone transition hover:bg-rose-500/15 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen text-ivory">
      <AmbientBackdrop />

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/[0.065] bg-[#08090e]/85 backdrop-blur-2xl lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="relative z-10 h-full w-64 border-r border-white/10 bg-[#090a10]"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-5 rounded-lg p-1.5 text-stone hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
              {SidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Glass Command Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/[0.06] bg-[#07080d]/70 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-stone lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCmdOpen(true)}
              className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2 text-xs text-stone transition hover:border-gold/35 hover:text-ivory sm:w-72"
            >
              <Command className="h-3.5 w-3.5 text-gold" />
              <span className="flex-1 text-left">Search or create…</span>
              <kbd className="hidden rounded border border-white/15 px-1.5 py-0.5 font-mono text-[10px] sm:inline">⌘K</kbd>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-emerald-300 sm:inline-flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Live GST Engine
            </span>
          </div>
        </header>

        {/* Route Outlet */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <ConfirmModal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => authApi.logout()}
        title="Leave Studio?"
        description="Your active session token will be cleared from this browser."
        confirmLabel="Sign Out"
      />
    </div>
  );
}
