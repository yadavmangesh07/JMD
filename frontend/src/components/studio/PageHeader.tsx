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
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
    >
      <div className="space-y-1.5">
        {backTo && (
          <button
            onClick={() => navigate(backTo)}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-stone transition hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
        )}
        {eyebrow && (
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            <span className="h-px w-5 bg-gold/60" />
            {eyebrow}
          </div>
        )}
        <h1 className="font-display text-3xl font-bold tracking-tight text-ivory sm:text-4xl">
          {title}{" "}
          {accent && (
            <span className="font-serif text-[1.12em] font-normal italic text-gold-gradient">
              {accent}
            </span>
          )}
        </h1>
        {subtitle && <p className="max-w-2xl text-sm text-stone">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </motion.div>
  );
}
