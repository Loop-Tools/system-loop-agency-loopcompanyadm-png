"use client";

import { useCallback, useEffect, useState } from "react";
import { X, Folder, File as FileIcon, Loader2, Home, ChevronRight, Check, Search } from "lucide-react";

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string | null;
}

interface BreadcrumbItem {
  id: string;
  name: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** Fired when the user confirms a selection */
  onSelect: (file: { id: string; name: string; mimeType: string; url: string }) => void;
  /** If true, allows the user to pick a folder (not only files). Default: true. */
  allowFolders?: boolean;
}

const FOLDER_MIME = "application/vnd.google-apps.folder";

/**
 * Modal that lets the user navigate their tenant's connected Drive and
 * pick a file or folder. The parent gets the Drive URL back so it can be
 * stored in a task field.
 */
export default function DrivePickerModal({ open, onClose, onSelect, allowFolders = true }: Props) {
  const [folderStack, setFolderStack] = useState<BreadcrumbItem[]>([]);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<DriveFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<DriveFile[] | null>(null);
  const currentFolderId = folderStack[folderStack.length - 1]?.id || null;
  const isSearching = searchResults !== null;

  const load = useCallback(async (folderId: string | null) => {
    setLoading(true);
    setError(null);
    setSelected(null);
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
      setError(e instanceof Error ? e.message : "Erro");
      setFiles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }
    setLoading(true);
    setError(null);
    setSelected(null);
    try {
      const res = await fetch(`/api/drive/files?q=${encodeURIComponent(trimmed)}`);
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "Erro ao pesquisar");
      }
      const data = await res.json();
      setSearchResults(data.files || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro");
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounce search
  useEffect(() => {
    if (!open) return;
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => handleSearch(searchQuery), 400);
    return () => clearTimeout(timer);
  }, [searchQuery, open, handleSearch]);

  useEffect(() => {
    if (!open) return;
    // Reset state on open so a fresh picker starts at root
    setFolderStack([]);
    setSelected(null);
    setSearchQuery("");
    setSearchResults(null);
    load(null);
  }, [open, load]);

  useEffect(() => {
    if (!open || isSearching) return;
    load(currentFolderId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFolderId]);

  // Escape key closes
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleRowClick = (file: DriveFile) => {
    if (file.mimeType === FOLDER_MIME) {
      setSearchQuery("");
      setSearchResults(null);
      setFolderStack((s) => [...s, { id: file.id, name: file.name }]);
    } else {
      setSelected(file);
    }
  };

  const handleFolderSelect = () => {
    if (!allowFolders) return;
    const current = folderStack[folderStack.length - 1];
    if (!current) return;
    // Build a canonical Drive folder URL
    const url = `https://drive.google.com/drive/folders/${current.id}`;
    onSelect({ id: current.id, name: current.name, mimeType: FOLDER_MIME, url });
  };

  const handleConfirm = () => {
    if (!selected) return;
    const url = `https://drive.google.com/file/d/${selected.id}/view`;
    onSelect({ id: selected.id, name: selected.name, mimeType: selected.mimeType, url });
  };

  const goToBreadcrumb = (index: number) => setFolderStack((s) => s.slice(0, index + 1));

  const displayFiles = isSearching ? searchResults : files;
  // Sort: folders first, then files, alpha (search results keep server order)
  const sorted = isSearching
    ? displayFiles
    : [...displayFiles].sort((a, b) => {
        const af = a.mimeType === FOLDER_MIME;
        const bf = b.mimeType === FOLDER_MIME;
        if (af && !bf) return -1;
        if (!af && bf) return 1;
        return a.name.localeCompare(b.name);
      });

  return (
    <div
      className="fixed inset-0 z-[11000] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-800">Escolher do Drive</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 py-2 border-b border-slate-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pesquisar no Drive…"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-400 placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(""); setSearchResults(null); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-slate-100 text-slate-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Breadcrumb */}
        {!isSearching && (
        <div className="flex items-center flex-wrap gap-1 px-5 py-2 text-sm border-b border-slate-100 bg-slate-50/50">
          <button
            onClick={() => setFolderStack([])}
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
                className="px-2 py-1 rounded hover:bg-slate-100 text-slate-600 truncate max-w-[150px]"
              >
                {f.name}
              </button>
            </div>
          ))}
        </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-12 flex items-center justify-center text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Carregando…
            </div>
          ) : error ? (
            <div className="p-8 text-center text-rose-600 text-sm">{error}</div>
          ) : sorted.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              {isSearching ? "Nenhum resultado encontrado" : "Pasta vazia"}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {sorted.map((file) => {
                const isFolder = file.mimeType === FOLDER_MIME;
                const isSelected = selected?.id === file.id;
                return (
                  <li key={file.id}>
                    <button
                      onClick={() => handleRowClick(file)}
                      className={`w-full flex items-center gap-3 px-5 py-2.5 hover:bg-slate-50 transition text-left ${
                        isSelected ? "bg-violet-50" : ""
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          isFolder ? "bg-violet-50 text-violet-600" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {isFolder ? <Folder className="w-4 h-4" /> : <FileIcon className="w-4 h-4" />}
                      </div>
                      <span className="text-sm text-slate-800 truncate flex-1">{file.name}</span>
                      {isSelected && <Check className="w-4 h-4 text-violet-600" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-slate-100">
          <div className="text-xs text-slate-500">
            {selected ? (
              <>Arquivo selecionado: <span className="font-medium text-slate-700">{selected.name}</span></>
            ) : allowFolders && folderStack.length > 0 ? (
              <>Ou escolhe esta pasta inteira</>
            ) : (
              <>Clica em um arquivo para selecionar</>
            )}
          </div>
          <div className="flex items-center gap-2">
            {allowFolders && folderStack.length > 0 && !selected && (
              <button
                onClick={handleFolderSelect}
                className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
              >
                Usar esta pasta
              </button>
            )}
            <button
              onClick={onClose}
              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirm}
              disabled={!selected}
              className="px-3 py-1.5 text-sm rounded-lg bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Selecionar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
