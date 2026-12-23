import React from "react";
import { Loader2, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "gold" | "ghost" | "outline" | "danger" | "subtle";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
}

export function Button({
  variant = "gold",
  size = "md",
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const styles = {
    gold: "btn-chamfer bg-[var(--accent-solid)] text-white font-semibold hover:bg-[var(--accent-deep)]",
    outline:
      "border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)]",
    subtle: "bg-[var(--bg-2)] text-[var(--fg)] hover:border-[var(--line-strong)] border border-[var(--line)]",
    ghost: "text-[var(--fg-2)] hover:text-[var(--fg)] hover:bg-[var(--bg-2)]",
    danger: "border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20",
  }[variant];

  const sizing = {
    sm: "px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.1em] gap-1.5 rounded",
    md: "px-4 py-2.5 text-xs font-mono uppercase tracking-[0.12em] gap-2 rounded",
    lg: "px-5 py-3 text-xs font-mono uppercase tracking-[0.14em] gap-2 rounded",
    icon: "h-9 w-9 p-0 rounded",
  }[size];

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center whitespace-nowrap font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-45",
        styles,
        sizing,
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className={cn(
              "brk relative z-10 w-full border border-[var(--line-strong)] bg-[var(--surface)] shadow-2xl",
              maxWidth
            )}
          >
            <div className="flex items-start justify-between border-b border-[var(--line)] px-6 py-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[var(--fg)]">
                  {title}
                </h2>
                {subtitle && <p className="mt-0.5 text-xs text-[var(--fg-2)]">{subtitle}</p>}
              </div>
              <button
                onClick={onClose}
                className="rounded-full border border-[var(--line)] p-1.5 text-[var(--fg-2)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[80vh] overflow-y-auto px-6 py-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = "Are you sure?",
  description = "This action cannot be undone.",
  confirmLabel = "Delete",
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-[var(--fg-2)]">{description}</p>
      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse bg-[var(--bg-2)]", className)} />;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="glass-panel brk flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[var(--fg)]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-[var(--fg-2)]">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
