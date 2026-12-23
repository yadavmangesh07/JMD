import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Folder, FolderOpen, Search } from "lucide-react";
import { toast } from "sonner";
import { clientApi } from "@/services/apiServices";
import type { Client } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { EmptyState, Skeleton } from "@/components/ui/primitives";

export default function FilesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    clientApi
      .list()
      .then(setClients)
      .catch(() => toast.error("Failed to load folders"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => c.name.toLowerCase().includes(q));
  }, [clients, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Cloud Vault"
        title="Project"
        accent="Files"
        subtitle="Central Cloudinary-backed design vault organized by client folder."
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input className="studio-input pl-10" placeholder="Search client folder…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={FolderOpen} title="No folders found" description="Add a client to automatically provision their project vault." />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">
          {filtered.map((c) => (
            <SpotlightCard
              key={c.id}
              onClick={() => navigate(`/files/${c.id}`)}
              className="group flex cursor-pointer flex-col items-center p-6 text-center transition hover:border-[var(--accent-line)]"
            >
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-none border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)] transition group-hover:scale-105">
                <Folder className="h-6 w-6" />
              </div>
              <p className="w-full truncate font-display text-sm font-semibold text-ivory">{c.name}</p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted">Open Vault</p>
            </SpotlightCard>
          ))}
        </div>
      )}
    </div>
  );
}
