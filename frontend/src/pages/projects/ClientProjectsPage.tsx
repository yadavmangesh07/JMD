import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Copy, ExternalLink, FileText, FolderPlus, Loader2, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { clientApi, projectApi } from "@/services/apiServices";
import { getApiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Client, Project } from "@/types";
import { PageHeader } from "@/components/studio/PageHeader";
import { SpotlightCard } from "@/components/studio/SpotlightCard";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { Button, EmptyState, Skeleton } from "@/components/ui/primitives";

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_PRESET as string | undefined;

export default function ClientProjectsPage() {
  const { clientId } = useParams();
  const [client, setClient] = useState<Client | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState("");
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const load = async () => {
    if (!clientId) return;
    setLoading(true);
    try {
      const [c, projs] = await Promise.all([clientApi.get(clientId), projectApi.byClient(clientId)]);
      setClient(c);
      setProjects(projs);
    } catch {
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [clientId]);

  const createProject = async () => {
    if (!clientId || !newTitle.trim()) return;
    try {
      await projectApi.create({ clientId, title: newTitle.trim(), status: "ONGOING" });
      toast.success("Project folder created");
      setNewTitle("");
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const uploadFile = async (projectId: string, file: File | undefined) => {
    if (!file) return;
    if (!CLOUD_NAME || !UPLOAD_PRESET) {
      return toast.error("Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_PRESET in .env");
    }
    setUploadingId(projectId);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", UPLOAD_PRESET);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/upload`, { method: "POST", body: fd });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      await projectApi.addDocument(projectId, { name: file.name, url: data.secure_url, type: file.type });
      toast.success("Uploaded to vault");
      load();
    } catch (err) {
      toast.error(getApiError(err, "Upload failed"));
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        backTo="/files"
        eyebrow="Client Vault"
        title={client?.name || "Loading…"}
        accent="Projects"
        subtitle="Organize site photos, CAD drawings, and sign-off PDFs per project."
      />

      {!CLOUD_NAME && (
        <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
          Configure <code className="font-mono">VITE_CLOUDINARY_CLOUD_NAME</code> and{" "}
          <code className="font-mono">VITE_CLOUDINARY_PRESET</code> to enable direct browser uploads.
        </div>
      )}

      <div className="glass-panel flex flex-col gap-3 rounded-none p-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="studio-label">New Project Folder</label>
          <input className="studio-input" placeholder="e.g. Bandra Flagship Store 2026" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
        </div>
        <Button onClick={createProject} disabled={!newTitle.trim()}>
          <FolderPlus className="h-4 w-4" /> Create Project
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-64" />
      ) : projects.length === 0 ? (
        <EmptyState icon={UploadCloud} title="No projects yet" description="Create a project folder above to start uploading assets." />
      ) : (
        <div className="space-y-5">
          {projects.map((p) => (
            <SpotlightCard key={p.id} className="p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight text-ivory">{p.title}</h3>
                  <StatusBadge status={p.status} />
                </div>
                <span className="font-mono text-xs text-muted">{formatDate(p.createdAt)}</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {p.documents.map((doc) => (
                  <div key={doc.fileId} className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--bg-2)] p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {doc.type?.startsWith("image/") ? (
                        <img src={doc.url} alt={doc.name} className="h-10 w-10 rounded-lg object-cover" />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                          <FileText className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-ivory">{doc.name}</p>
                        <a href={doc.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-[var(--accent)] hover:underline">
                          Open <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(doc.url);
                          toast.success("Link copied");
                        }}
                        className="rounded-lg p-1.5 text-stone hover:bg-[var(--bg-2)] hover:text-ivory"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={async () => {
                          await projectApi.removeDocument(p.id, doc.fileId);
                          toast.success("Removed");
                          load();
                        }}
                        className="rounded-lg p-1.5 text-stone hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--bg-2)] py-4 text-xs font-medium text-stone transition hover:border-[var(--accent)] hover:text-[var(--accent)]">
                {uploadingId === p.id ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" /> Uploading…
                  </>
                ) : (
                  <>
                    <UploadCloud className="h-4 w-4" /> Upload Image or Document
                  </>
                )}
                <input type="file" className="hidden" onChange={(e) => uploadFile(p.id, e.target.files?.[0])} />
              </label>
            </SpotlightCard>
          ))}
        </div>
      )}
    </div>
  );
}
