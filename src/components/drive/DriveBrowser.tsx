"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Folder, File as FileIcon, Image as ImageIcon, FileText, FileVideo, FileAudio,
  Upload, FolderPlus, MoreVertical, Download, Pencil, Trash2, Loader2, Home, ChevronRight, LogOut,
  Eye, X, CheckSquare, Square,
} from "lucide-react";

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string | null;
  modifiedTime?: string | null;
  thumbnailLink?: string | null;
  webViewLink?: string | null;
  iconLink?: string | null;
}

interface BreadcrumbItem {
  id: string;
  name: string;
}

interface Props {
  role: string;
  accountEmail: string | null;
  connectedByName: string | null;
  /** Deep link: open the browser already navigated into this folder */
  initialFolderId?: string | null;
  /** Deep link: open the browser at the parent folder of this file, highlighted */
  initialFileId?: string | null;
}

const FOLDER_MIME = "application/vnd.google-apps.folder";
const GOOGLE_APPS_MIMES = new Set([
  "application/vnd.google-apps.document",
  "application/vnd.google-apps.spreadsheet",
  "application/vnd.google-apps.presentation",
  "application/vnd.google-apps.form",
  "application/vnd.google-apps.drawing",
]);
const MUTATING_ROLES = new Set(["ADMIN", "DIRECTOR", "COLLABORATOR", "COMERCIAL"]);

function getPreviewType(mimeType: string): "image" | "video" | "audio" | "pdf" | "google-app" | "other" {
  if (GOOGLE_APPS_MIMES.has(mimeType)) return "google-app";
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType === "application/pdf") return "pdf";
  return "other";
}

function getFileIcon(mimeType: string) {
  if (mimeType === FOLDER_MIME) return Folder;
  if (mimeType.startsWith("image/")) return ImageIcon;
  if (mimeType.startsWith("video/")) return FileVideo;
  if (mimeType.startsWith("audio/")) return FileAudio;
  if (mimeType.includes("document") || mimeType.includes("text") || mimeType.includes("pdf")) return FileText;
  return FileIcon;
}

function formatBytes(size?: string | null) {
  if (!size) return "—";
  const n = Number(size);
  if (Number.isNaN(n)) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

function formatDate(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" });
}

export default function DriveBrowser({
  role,
  accountEmail,
  connectedByName,
  initialFolderId,
  initialFileId,
}: Props) {
  const [folderStack, setFolderStack] = useState<BreadcrumbItem[]>([]);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadQueue, setUploadQueue] = useState<{ name: string; pct: number }[]>([]);
  const [menuOpenFor, setMenuOpenFor] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; value: string } | null>(null);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [previewFile, setPreviewFile] = useState<DriveFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canMutate = MUTATING_ROLES.has(role);
  const isAdmin = role === "ADMIN";
  const currentFolderId = folderStack[folderStack.length - 1]?.id || null;

  const loadFolder = useCallback(async (folderId: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const url = folderId ? `/api/drive/files?folderId=${folderId}` : "/api/drive/files";
      const res = await fetch(url);
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "Erro ao listar");
      }
      const data = await res.json();
      setFiles(data.files || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro desconhecido");
      setFiles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Deep-link handling: if an initial folderId or fileId was passed (via
  // query string), resolve its path and seed the folder stack on mount.
  // We only do this once on mount — after that the user navigates normally.
  useEffect(() => {
    let cancelled = false;
    async function resolveDeepLink() {
      try {
        if (initialFileId) {
          // Fetch the file's metadata to learn its parent folder.
          const res = await fetch(`/api/drive/files/${initialFileId}`);
          if (!res.ok) throw new Error("Arquivo não encontrado no Drive deste tenant");
          const { file } = await res.json();
          setHighlightId(file.id);
          // If it's a folder itself, open into it; otherwise go to the parent.
          if (file.mimeType === FOLDER_MIME) {
            await seedFolderStack(file.id);
          } else {
            const parentId = file.parents?.[0];
            if (parentId) {
              await seedFolderStack(parentId);
            }
          }
        } else if (initialFolderId) {
          await seedFolderStack(initialFolderId);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Erro ao abrir link do Drive");
        }
      }
    }

    async function seedFolderStack(folderId: string) {
      // Use the list endpoint to get the breadcrumb in one call.
      const res = await fetch(`/api/drive/files?folderId=${folderId}`);
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "Erro ao abrir pasta");
      }
      const data = await res.json();
      if (cancelled) return;
      const stack: BreadcrumbItem[] = (data.breadcrumb || []).map(
        (b: { id: string; name: string }) => ({ id: b.id, name: b.name })
      );
      setFolderStack(stack);
    }

    resolveDeepLink();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadFolder(currentFolderId);
  }, [currentFolderId, loadFolder]);

  // Clear the highlight after a few seconds so the row animation fades out.
  useEffect(() => {
    if (!highlightId) return;
    const t = setTimeout(() => setHighlightId(null), 4000);
    return () => clearTimeout(t);
  }, [highlightId]);

  // Close action menu on outside click
  useEffect(() => {
    if (!menuOpenFor) return;
    const onClick = () => setMenuOpenFor(null);
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [menuOpenFor]);

  const openFolder = (folder: DriveFile) => {
    setSelected(new Set());
    setFolderStack((s) => [...s, { id: folder.id, name: folder.name }]);
  };

  const goToBreadcrumb = (index: number) => {
    // index -1 = root
    setFolderStack((s) => s.slice(0, index + 1));
  };

  const handleUploadClick = () => fileInputRef.current?.click();

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const fileList = Array.from(files);
    e.target.value = ""; // allow re-uploading same file
    await uploadMultipleFiles(fileList);
  };

  /**
   * Uploads multiple files sequentially via resumable sessions.
   * Each file bypasses the Vercel 4.5MB body limit by PUTting bytes
   * straight to Google after getting the upload URL from our API.
   */
  async function uploadMultipleFiles(files: File[]) {
    setUploadQueue(files.map((f) => ({ name: f.name, pct: 0 })));
    const errors: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const initRes = await fetch("/api/drive/files/resumable", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: file.name,
            mimeType: file.type || "application/octet-stream",
            size: file.size,
            parentId: currentFolderId || undefined,
          }),
        });
        if (!initRes.ok) {
          const j = await initRes.json().catch(() => ({}));
          throw new Error(j.error || "Falha ao iniciar upload");
        }
        const { uploadUrl } = await initRes.json();

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", uploadUrl, true);
          xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
          xhr.upload.onprogress = (ev) => {
            if (ev.lengthComputable) {
              setUploadQueue((q) =>
                q.map((item, idx) =>
                  idx === i ? { ...item, pct: Math.round((ev.loaded / ev.total) * 100) } : item
                )
              );
            }
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve();
            else reject(new Error(`Upload falhou: ${xhr.status} ${xhr.responseText}`));
          };
          xhr.onerror = () => reject(new Error("Erro de rede no upload"));
          xhr.send(file);
        });
      } catch (e) {
        errors.push(`${file.name}: ${e instanceof Error ? e.message : "Erro"}`);
      }
    }

    await loadFolder(currentFolderId);
    setUploadQueue([]);
    if (errors.length > 0) {
      alert(`Falha em ${errors.length} arquivo(s):\n${errors.join("\n")}`);
    }
  }

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    const res = await fetch("/api/drive/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newFolderName.trim(), parentId: currentFolderId || undefined }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      alert(j.error || "Erro ao criar pasta");
      return;
    }
    setCreatingFolder(false);
    setNewFolderName("");
    await loadFolder(currentFolderId);
  };

  const handleDelete = async (file: DriveFile) => {
    if (!confirm(`Mover "${file.name}" para o lixo?`)) return;
    const res = await fetch(`/api/drive/files/${file.id}`, { method: "DELETE" });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      alert(j.error || "Erro ao deletar");
      return;
    }
    await loadFolder(currentFolderId);
  };

  const handleRename = async (file: DriveFile, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === file.name) {
      setRenaming(null);
      return;
    }
    const res = await fetch(`/api/drive/files/${file.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      alert(j.error || "Erro ao renomear");
    }
    setRenaming(null);
    await loadFolder(currentFolderId);
  };

  const handleDownload = (file: DriveFile) => {
    window.open(`/api/drive/files/${file.id}/download`, "_blank");
  };

  const toggleSelect = (fileId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return next;
    });
  };

  const selectableFiles = useMemo(
    () => files.filter((f) => f.mimeType !== FOLDER_MIME),
    [files]
  );

  const toggleSelectAll = () => {
    if (selected.size === selectableFiles.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(selectableFiles.map((f) => f.id)));
    }
  };

  const handleBatchDownload = () => {
    const toDownload = files.filter((f) => selected.has(f.id) && f.mimeType !== FOLDER_MIME);
    toDownload.forEach((file, i) => {
      setTimeout(() => {
        const a = document.createElement("a");
        a.href = `/api/drive/files/${file.id}/download`;
        a.download = file.name;
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, i * 500);
    });
    setSelected(new Set());
  };

  const handleBatchDelete = async () => {
    const toDelete = files.filter((f) => selected.has(f.id));
    if (!confirm(`Mover ${toDelete.length} arquivo(s) para o lixo?`)) return;
    const errors: string[] = [];
    for (const file of toDelete) {
      const res = await fetch(`/api/drive/files/${file.id}`, { method: "DELETE" });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        errors.push(`${file.name}: ${j.error || "Erro"}`);
      }
    }
    setSelected(new Set());
    await loadFolder(currentFolderId);
    if (errors.length > 0) {
      alert(`Falha em ${errors.length} arquivo(s):\n${errors.join("\n")}`);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm("Desconectar Google Drive? Toda a equipa perderá acesso até reconectar.")) return;
    const res = await fetch("/api/auth/google/disconnect", { method: "POST" });
    if (res.ok) window.location.reload();
    else alert("Erro ao desconectar");
  };

  // Sort: folders first, then files, both alphabetical
  const sorted = useMemo(() => {
    return [...files].sort((a, b) => {
      const af = a.mimeType === FOLDER_MIME;
      const bf = b.mimeType === FOLDER_MIME;
      if (af && !bf) return -1;
      if (!af && bf) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [files]);

  return (
    <div className="space-y-4">
      {/* Header — connection info + actions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400 font-medium">Conectado</p>
            <p className="text-sm text-slate-700">
              {accountEmail || "—"}
              {connectedByName && <span className="text-slate-400"> · por {connectedByName}</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {canMutate && (
              <>
                <button
                  onClick={() => setCreatingFolder(true)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm text-slate-700"
                >
                  <FolderPlus className="w-4 h-4" />
                  Nova pasta
                </button>
              </>
            )}
            <button
              onClick={handleUploadClick}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium"
            >
              <Upload className="w-4 h-4" />
              Upload
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileSelected}
            />
            {isAdmin && (
              <button
                onClick={handleDisconnect}
                title="Desconectar Drive"
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-sm text-slate-600 hover:text-rose-600"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Breadcrumb */}
        <div className="flex items-center gap-1 mt-3 text-sm">
          <button
            onClick={() => goToBreadcrumb(-1)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-100 text-slate-600"
          >
            <Home className="w-3.5 h-3.5" />
            Início
          </button>
          {folderStack.map((f, i) => (
            <div key={f.id} className="flex items-center gap-1">
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <button
                onClick={() => goToBreadcrumb(i)}
                className="px-2 py-1 rounded hover:bg-slate-100 text-slate-600 truncate max-w-[200px]"
              >
                {f.name}
              </button>
            </div>
          ))}
        </div>

        {/* Upload progress */}
        {uploadQueue.length > 0 && (
          <div className="mt-3 space-y-2">
            {uploadQueue.map((item, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-violet-50 border border-violet-100">
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-violet-800 truncate max-w-[70%]">{item.name}</span>
                  <span className="text-violet-600 font-medium">{item.pct}%</span>
                </div>
                <div className="h-1.5 bg-violet-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-violet-600 transition-all"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* New folder inline input */}
        {creatingFolder && (
          <div className="mt-3 flex items-center gap-2">
            <input
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreateFolder();
                if (e.key === "Escape") {
                  setCreatingFolder(false);
                  setNewFolderName("");
                }
              }}
              placeholder="Nome da pasta"
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-400"
            />
            <button
              onClick={handleCreateFolder}
              className="px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm"
            >
              Criar
            </button>
            <button
              onClick={() => { setCreatingFolder(false); setNewFolderName(""); }}
              className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm text-slate-600"
            >
              Cancelar
            </button>
          </div>
        )}
      </div>

      {/* Selection bar */}
      {selected.size > 0 && (
        <div className="flex items-center justify-between bg-violet-50 rounded-xl border border-violet-200 px-4 py-2">
          <span className="text-sm text-violet-700 font-medium">
            {selected.size} arquivo(s) selecionado(s)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleBatchDownload}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium"
            >
              <Download className="w-4 h-4" />
              Baixar
            </button>
            {canMutate && (
              <button
                onClick={handleBatchDelete}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium"
              >
                <Trash2 className="w-4 h-4" />
                Excluir
              </button>
            )}
            <button
              onClick={() => setSelected(new Set())}
              className="px-3 py-1.5 rounded-lg border border-violet-200 hover:bg-violet-100 text-sm text-violet-600"
            >
              Limpar
            </button>
          </div>
        </div>
      )}

      {/* File list */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 flex items-center justify-center text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            Carregando…
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-600">{error}</div>
        ) : sorted.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Folder className="w-12 h-12 mx-auto mb-3 text-slate-200" />
            Pasta vazia
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {/* Select all header */}
            {selectableFiles.length > 1 && (
              <li className="flex items-center gap-3 px-4 py-2 bg-slate-50/50 border-b border-slate-100">
                <button onClick={toggleSelectAll} className="p-0.5 text-slate-400 hover:text-violet-600">
                  {selected.size === selectableFiles.length ? (
                    <CheckSquare className="w-4 h-4 text-violet-600" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
                <span className="text-xs text-slate-400">
                  {selected.size === selectableFiles.length ? "Desmarcar todos" : "Selecionar todos"}
                </span>
              </li>
            )}
            {sorted.map((file) => {
              const Icon = getFileIcon(file.mimeType);
              const isFolderItem = file.mimeType === FOLDER_MIME;
              const isRenaming = renaming?.id === file.id;
              const isSelected = selected.has(file.id);
              const isHighlighted = highlightId === file.id;

              return (
                <li
                  key={file.id}
                  className={`group flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition ${
                    isHighlighted ? "bg-violet-50 ring-2 ring-violet-300 ring-inset" : ""
                  } ${isSelected ? "bg-violet-50/50" : ""}`}
                >
                  {/* Checkbox for non-folders */}
                  {!isFolderItem ? (
                    <button onClick={() => toggleSelect(file.id)} className="p-0.5 text-slate-400 hover:text-violet-600 flex-shrink-0">
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-violet-600" />
                      ) : (
                        <Square className="w-4 h-4 opacity-0 group-hover:opacity-100 transition" />
                      )}
                    </button>
                  ) : (
                    <span className="w-5 flex-shrink-0" />
                  )}

                  <button
                    onClick={() => isFolderItem ? openFolder(file) : setPreviewFile(file)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        isFolderItem ? "bg-violet-50 text-violet-600" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      {isRenaming ? (
                        <input
                          autoFocus
                          value={renaming!.value}
                          onChange={(e) => setRenaming({ id: file.id, value: e.target.value })}
                          onBlur={() => handleRename(file, renaming!.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleRename(file, renaming!.value);
                            if (e.key === "Escape") setRenaming(null);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full px-2 py-1 border border-violet-300 rounded text-sm focus:outline-none"
                        />
                      ) : (
                        <p className="text-sm font-medium text-slate-800 truncate">{file.name}</p>
                      )}
                      <p className="text-xs text-slate-400">
                        {isFolderItem ? "Pasta" : formatBytes(file.size)} · {formatDate(file.modifiedTime)}
                      </p>
                    </div>
                  </button>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                    {!isFolderItem && (
                      <>
                        <button
                          onClick={() => setPreviewFile(file)}
                          title="Visualizar"
                          className="p-2 rounded-lg hover:bg-slate-200 text-slate-500"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDownload(file)}
                          title="Baixar"
                          className="p-2 rounded-lg hover:bg-slate-200 text-slate-500"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    {canMutate && (
                      <div className="relative" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setMenuOpenFor(menuOpenFor === file.id ? null : file.id)}
                          className="p-2 rounded-lg hover:bg-slate-200 text-slate-500"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        {menuOpenFor === file.id && (
                          <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-10">
                            <button
                              onClick={() => {
                                setRenaming({ id: file.id, value: file.name });
                                setMenuOpenFor(null);
                              }}
                              className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                            >
                              <Pencil className="w-4 h-4" />
                              Renomear
                            </button>
                            <button
                              onClick={() => {
                                handleDelete(file);
                                setMenuOpenFor(null);
                              }}
                              className="w-full px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                            >
                              <Trash2 className="w-4 h-4" />
                              Deletar
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Preview modal */}
      {previewFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setPreviewFile(null)}
        >
          <div
            className="relative bg-white rounded-2xl shadow-2xl w-[90vw] max-w-5xl h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200">
              <h3 className="text-sm font-medium text-slate-800 truncate flex-1 mr-4">
                {previewFile.name}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownload(previewFile)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm text-slate-600"
                >
                  <Download className="w-4 h-4" />
                  Baixar
                </button>
                <button
                  onClick={() => setPreviewFile(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal body */}
            <div className="flex-1 overflow-auto flex items-center justify-center bg-slate-50 p-4">
              <PreviewContent file={previewFile} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PreviewContent({ file }: { file: DriveFile }) {
  const type = getPreviewType(file.mimeType);
  const downloadUrl = `/api/drive/files/${file.id}/download`;

  switch (type) {
    case "image":
      return (
        <img
          src={downloadUrl}
          alt={file.name}
          className="max-w-full max-h-full object-contain rounded-lg"
        />
      );
    case "video":
      return (
        <video controls className="max-w-full max-h-full rounded-lg">
          <source src={downloadUrl} type={file.mimeType} />
          Seu navegador não suporta este vídeo.
        </video>
      );
    case "audio":
      return (
        <div className="flex flex-col items-center gap-4">
          <FileAudio className="w-16 h-16 text-slate-300" />
          <audio controls src={downloadUrl} className="w-full max-w-md" />
        </div>
      );
    case "pdf":
      return (
        <iframe
          src={downloadUrl}
          title={file.name}
          className="w-full h-full rounded-lg border border-slate-200"
        />
      );
    case "google-app":
      return file.webViewLink ? (
        <iframe
          src={file.webViewLink.replace(/\/edit.*$/, "/preview")}
          title={file.name}
          className="w-full h-full rounded-lg border border-slate-200"
          sandbox="allow-scripts allow-same-origin"
        />
      ) : (
        <p className="text-slate-500 text-sm">
          Não foi possível carregar a pré-visualização deste arquivo Google.
        </p>
      );
    default:
      return (
        <div className="flex flex-col items-center gap-4 text-slate-400">
          <FileIcon className="w-16 h-16" />
          <p className="text-sm">Pré-visualização não disponível para este tipo de arquivo.</p>
          {file.webViewLink && (
            <a
              href={file.webViewLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium"
            >
              <Eye className="w-4 h-4" />
              Abrir no Google Drive
            </a>
          )}
        </div>
      );
  }
}
