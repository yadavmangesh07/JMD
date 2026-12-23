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
  Moon,
  ReceiptIndianRupee,
  Settings,
  ShoppingCart,
  Sun,
  Truck,
  Users,
  X,
} from "lucide-react";
import { AmbientBackdrop } from "@/components/studio/AmbientBackdrop";
import { CommandPalette } from "@/components/studio/CommandPalette";
import { DraftingFrame } from "@/components/studio/DraftingFrame";
import { JmdLogo } from "@/components/studio/JmdLogo";
import { useTheme } from "@/hooks/useTheme";
import { authApi } from "@/services/apiServices";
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
      { to: "/challans", label: "Challans", icon: Truck },
      { to: "/invoices", label: "Invoices", icon: FileText },
      { to: "/credit-notes", label: "Credit Notes", icon: ReceiptIndianRupee },
      { to: "/wcc", label: "Certificates", icon: FileCheck2 },
    ],
  },
  {
    title: "Operations",
    items: [
      { to: "/purchases", label: "Purchases", icon: ShoppingCart },
      { to: "/files", label: "Project Vault", icon: FolderOpen },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AppShell() {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const user = authApi.currentUser();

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
      {/* Official JMD Logo */}
      <Link to="/dashboard" className="flex h-20 items-center justify-between border-b border-[var(--line)] px-6">
        <JmdLogo className="h-8 w-auto" decorative />
        <span className="font-mono-tech border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--accent)]">
          V2
        </span>
      </Link>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3.5 py-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="font-mono-tech mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--fg-3)]">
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
                      "font-mono-tech group relative flex items-center gap-3 rounded-full px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
                      active ? "text-white" : "text-[var(--fg-2)] hover:text-[var(--fg)]"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[var(--accent-solid)]"
                      />
                    )}
                    <Icon
                      className={cn(
                        "relative z-10 h-4 w-4 transition",
                        active ? "text-white" : "text-[var(--fg-3)] group-hover:text-[var(--accent)]"
                      )}
                    />
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer User Block */}
      <div className="border-t border-[var(--line)] p-4">
        <div className="flex items-center justify-between border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[var(--fg)]">{user?.username || "Operator"}</p>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">
              {user?.role || "USER"}
            </p>
          </div>
          <button
            onClick={() => setLogoutOpen(true)}
            title="Sign out"
            className="rounded-full border border-[var(--line)] p-1.5 text-[var(--fg-2)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen text-[var(--fg)]">
      <AmbientBackdrop />
      <DraftingFrame />

      {/* Desktop Sidebar */}
      <aside className="fixed bottom-[var(--frame)] left-[var(--frame)] top-[var(--frame)] z-30 hidden w-60 border-r border-[var(--line)] bg-[var(--surface)] backdrop-blur-xl lg:block">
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
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="relative z-10 h-full w-64 border-r border-[var(--line)] bg-[var(--surface)]"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-5 rounded-full border border-[var(--line)] p-1.5 text-[var(--fg-2)]"
              >
                <X className="h-4 w-4" />
              </button>
              {SidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-[calc(15rem+var(--frame))]">
        {/* Portfolio-Matched Floating Pill Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--line)] bg-[var(--surface-glass)] px-4 backdrop-blur-md sm:px-8 lg:mr-[var(--frame)] lg:mt-[var(--frame)]">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-full border border-[var(--line)] bg-[var(--surface)] p-2 text-[var(--fg-2)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCmdOpen(true)}
              className="font-mono-tech flex items-center gap-2.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-[var(--fg-2)] shadow-sm transition hover:border-[var(--accent)] hover:text-[var(--fg)] sm:w-72"
            >
              <Command className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="flex-1 text-left">Jump or create…</span>
              <kbd className="hidden border border-[var(--line)] px-1.5 py-0.5 text-[9px] sm:inline">⌘K</kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="font-mono-tech hidden items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--fg-2)] sm:inline-flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
              GST Engine Live
            </span>

            {/* Exact Portfolio Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-[var(--line)] bg-[var(--surface)] shadow-sm transition-all duration-300 hover:rotate-12 hover:border-[var(--accent)]"
            >
              <AnimatePresence mode="wait" initial={false}>
                {theme === "dark" ? (
                  <motion.span
                    key="sun"
                    initial={{ scale: 0.6, opacity: 0, rotate: -45 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.6, opacity: 0, rotate: 45 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Sun className="h-4 w-4 text-amber-300" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="moon"
                    initial={{ scale: 0.6, opacity: 0, rotate: 45 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.6, opacity: 0, rotate: -45 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Moon className="h-4 w-4 text-[var(--fg)]" />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1460px] flex-1 px-4 py-8 sm:px-8 xl:pr-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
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
        title="Sign Out?"
        description="Your active session token will be cleared from this browser."
        confirmLabel="Sign Out"
      />
    </div>
  );
}
