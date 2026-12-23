import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export function PageHeader({
  eyebrow,
  title,
  accent,
  subtitle,
  backTo,
  actions,
}: {
  eyebrow?: string;
  title: string;
  accent?: string;
  subtitle?: string;
  backTo?: string;
  actions?: React.ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="mb-8 flex flex-col gap-4 border-b border-[var(--line)] pb-6 md:flex-row md:items-end md:justify-between"
    >
      <div className="space-y-1.5">
        {backTo && (
          <button
            onClick={() => navigate(backTo)}
            className="font-mono-tech mb-2 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--fg-2)] transition hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
        )}
        {eyebrow && (
          <div className="font-mono-tech flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
            <span className="h-[2px] w-6 bg-[var(--accent)]" />
            {eyebrow}
          </div>
        )}
        <h1 className="font-display text-4xl font-black uppercase leading-[0.94] tracking-tight text-[var(--fg)] sm:text-5xl">
          {title}{" "}
          {accent && <span className="text-[var(--accent)]">{accent}</span>}
        </h1>
        {subtitle && <p className="max-w-2xl text-sm text-[var(--fg-2)]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </motion.div>
  );
}
