import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, ExternalLink, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { openBlobDownload } from "@/lib/utils";

export function PdfPreviewDrawer({
  open,
  title,
  filename,
  loader,
  onClose,
}: {
  open: boolean;
  title: string;
  filename: string;
  loader: (() => Promise<Blob>) | null;
  onClose: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !loader) return;
    let active = true;
    let objectUrl: string | null = null;
    setLoading(true);
    setError(null);
    setUrl(null);
    loader()
      .then((b) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(b);
        setBlob(b);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (active) setError("Could not render PDF preview.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, loader]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-3xl flex-col border-l border-[var(--line-strong)] bg-[var(--surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <div>
                <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                  Live PDF Plate
                </p>
                <h3 className="font-display text-xl font-extrabold uppercase text-[var(--fg)]">{title}</h3>
              </div>
              <div className="flex items-center gap-2">
                {url && (
                  <Button variant="outline" size="sm" onClick={() => window.open(url, "_blank")}>
                    <ExternalLink className="h-3.5 w-3.5" /> Open
                  </Button>
                )}
                {blob && (
                  <Button variant="gold" size="sm" onClick={() => openBlobDownload(blob, filename)}>
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                )}
                <button
                  onClick={onClose}
                  className="rounded-full border border-[var(--line)] p-2 text-[var(--fg-2)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-[var(--bg-2)] p-3">
              {loading && (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-[var(--fg-2)]">
                  <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
                  <p className="font-mono-tech text-xs uppercase tracking-widest">Rendering PDF…</p>
                </div>
              )}
              {error && <div className="flex h-full items-center justify-center text-sm text-rose-500">{error}</div>}
              {!loading && url && (
                <iframe title={title} src={url} className="h-full w-full border border-[var(--line)] bg-white" />
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
