"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval,
  getDay, isSameDay, addMonths, subMonths, isToday,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { showToast } from "@/lib/toast";
import {
  MessageSquare, Calendar, Search, FileText, Image, Video, List, Users,
  ChevronLeft, ChevronRight, MoreHorizontal, CalendarClock, Trash2, X, Loader2,
  LayoutGrid, Send,
} from "lucide-react";
import LoopSpinner from "@/components/LoopSpinner";

interface Content {
  id: string; title: string; date: string; scheduledAt: string | null; type: string | null; networks: string;
  status: string; pillar: string | null; mediaFiles: string; mediaUrl: string | null;
  user: { id: string; name: string };
  comments: { id: string }[];
}
interface Client { id: string; name: string; }
interface Props { contents: Content[]; isAdmin: boolean; isCollaborator?: boolean; clients: Client[]; page: number; totalPages: number; total: number; }

const STATUS_OPTS_INTERNAL = [
  { value: "ALL", label: "Todos" }, { value: "PENDING", label: "Pendentes" },
  { value: "ADMIN_REVIEW", label: "Revisão interna" }, { value: "ADMIN_REVIEW_REJECTED", label: "Devolvidos" },
  { value: "AWAITING_DATE", label: "Aguarda data" }, { value: "CLIENT_REVIEW", label: "Aprovação cliente" },
  { value: "CLIENT_APPROVED", label: "Aprovados" }, { value: "SCHEDULED", label: "Programados" },
  { value: "PUBLISHED", label: "Publicados" }, { value: "CLIENT_REJECTED", label: "Não aprovados" },
];

const STATUS_OPTS_CLIENT = [
  { value: "ALL", label: "Todos" }, { value: "CLIENT_REVIEW", label: "Em análise" },
  { value: "CLIENT_APPROVED", label: "Aprovados" }, { value: "SCHEDULED", label: "Programados" },
  { value: "PUBLISHED", label: "Publicados" }, { value: "REJECTED", label: "Não aprovados" },
];

const STATUS_V2: Record<string, { bg: string; color: string; label: string }> = {
  PENDING:                { bg: "rgba(245,158,11,0.15)",  color: "#f59e0b", label: "Pendente" },
  ADMIN_REVIEW:           { bg: "rgba(59,130,246,0.15)",  color: "#60a5fa", label: "Revisão interna" },
  ADMIN_REVIEW_REJECTED:  { bg: "rgba(249,115,22,0.15)",  color: "#fb923c", label: "Devolvido" },
  AWAITING_DATE:          { bg: "rgba(168,85,247,0.15)",  color: "#c084fc", label: "Aguarda data" },
  APPROVED:               { bg: "rgba(16,185,129,0.15)",  color: "#34d399", label: "Aprovado" },
  REJECTED:               { bg: "rgba(239,68,68,0.15)",   color: "#f87171", label: "Reprovado" },
  SCHEDULED:              { bg: "rgba(6,182,212,0.15)",   color: "#22d3ee", label: "Programado" },
  PUBLISHED:              { bg: "rgba(139,92,246,0.15)",  color: "#a78bfa", label: "Publicado" },
  CLIENT_REVIEW:          { bg: "rgba(230,127,250,0.15)", color: "#e67efa", label: "Aprovação cliente" },
  CLIENT_APPROVED:        { bg: "rgba(16,185,129,0.15)",  color: "#34d399", label: "Aprovado" },
  CLIENT_REJECTED:        { bg: "rgba(239,68,68,0.15)",   color: "#f87171", label: "Não aprovado" },
};

const STATUS_DOT: Record<string, string> = {
  PENDING: "#f59e0b", ADMIN_REVIEW: "#60a5fa", ADMIN_REVIEW_REJECTED: "#fb923c",
  AWAITING_DATE: "#c084fc", APPROVED: "#34d399", SCHEDULED: "#22d3ee",
  PUBLISHED: "#a78bfa", REJECTED: "#f87171",
  CLIENT_REVIEW: "#e67efa", CLIENT_APPROVED: "#34d399", CLIENT_REJECTED: "#f87171",
};

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function getYoutubeThumbnail(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? `https://img.youtube.com/vi/${match[1]}/mqdefault.jpg` : null;
}

function getDriveThumbnail(url: string): string | null {
  const match = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([a-zA-Z0-9_-]+)/);
  return match ? `https://drive.google.com/thumbnail?id=${match[1]}&sz=w320` : null;
}

function isImageUrl(url: string): boolean {
  return url.match(/\.(jpg|jpeg|png|gif|webp|avif)$/i) !== null ||
    (url.startsWith("/uploads/") && !url.match(/\.(mp4|mov|webm|avi)$/i));
}

function getThumbnailSrc(mediaFiles: string, mediaUrl: string | null): string | null {
  try {
    const files: { url: string; label: string }[] = JSON.parse(mediaFiles || "[]");
    if (files.length > 0) {
      const capa = files.find((f) => f.label?.toLowerCase().includes("capa") && f.url);
      const anyImage = files.find((f) => f.url && isImageUrl(f.url));
      return (capa || anyImage || files[0])?.url ?? null;
    }
  } catch { /* ignore */ }
  return mediaUrl;
}

/** 80×80 square thumbnail for V2 card layout */
function ThumbnailV2({ mediaFiles, mediaUrl, type }: { mediaFiles: string; mediaUrl: string | null; type: string | null }) {
  const src = getThumbnailSrc(mediaFiles, mediaUrl);
  const SIZE = "w-[80px] h-[80px] flex-shrink-0 rounded-xl overflow-hidden";

  if (src && typeof src === "string") {
    const ytThumb = getYoutubeThumbnail(src);
    if (ytThumb) return (
      <div className={`${SIZE} relative bg-slate-900`}>
        <img src={ytThumb} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
          <Video className="w-5 h-5 text-white drop-shadow" />
        </div>
      </div>
    );
    if (src.match(/\.(mp4|mov|webm|avi)$/i)) return (
      <div className={`${SIZE} relative bg-slate-900`}>
        <video src={src} className="w-full h-full object-cover" muted preload="metadata" />
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <Video className="w-5 h-5 text-white" />
        </div>
      </div>
    );
    if (src.match(/\.(jpg|jpeg|png|gif|webp|avif)$/i) || src.startsWith("/uploads/")) return (
      <div className={`${SIZE} bg-slate-100`}>
        <img src={src} alt="" className="w-full h-full object-cover" />
      </div>
    );
    const driveThumb = getDriveThumbnail(src);
    if (driveThumb) return (
      <div className={`${SIZE} relative bg-slate-900`}>
        <img src={driveThumb} alt="" className="w-full h-full object-cover"
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
          <Video className="w-5 h-5 text-white drop-shadow" />
        </div>
      </div>
    );
    return (
      <div className={`${SIZE} bg-slate-800 flex items-center justify-center`}>
        <Video className="w-5 h-5 text-slate-400" />
      </div>
    );
  }

  const t = type?.toLowerCase() || "";
  const icon = t.includes("vídeo") || t.includes("video") || t.includes("reels") || t.includes("reel")
    ? <Video className="w-5 h-5 text-slate-400" />
    : t.includes("foto") || t.includes("imagem") || t.includes("carrossel") || t.includes("story")
    ? <Image className="w-5 h-5 text-slate-400" />
    : <FileText className="w-5 h-5 text-slate-400" />;

  return (
    <div className={`${SIZE} bg-slate-100 flex items-center justify-center`}>{icon}</div>
  );
}

function StatusBadgeV2({ status }: { status: string }) {
  const s = STATUS_V2[status];
  if (!s) return <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-slate-100 text-slate-500">{status}</span>;
  return (
    <span
      className="text-xs px-2.5 py-1 rounded-full font-semibold"
      style={{ background: s.bg, color: s.color }}
    >
      {s.label}
    </span>
  );
}

function CalendarView({ filtered, isAdmin }: { filtered: Content[]; isAdmin: boolean }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startPad = getDay(monthStart);
  const monthContents = filtered.filter(c => {
    if (!c.date) return false;
    const d = new Date(c.date);
    return d >= monthStart && d <= monthEnd;
  });
  const isCurrentMonth = format(currentMonth, "yyyy-MM") === format(new Date(), "yyyy-MM");

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#1a0d2c] capitalize">
            {format(currentMonth, "MMMM yyyy", { locale: ptBR })}
          </span>
          {!isCurrentMonth && (
            <button onClick={() => setCurrentMonth(new Date())}
              className="text-xs px-2 py-0.5 rounded-md border border-slate-200 text-slate-500 hover:bg-slate-100 transition-colors">
              Hoje
            </button>
          )}
        </div>
        <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 border-b border-slate-100">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-2 text-center text-xs font-semibold text-slate-400 uppercase tracking-wide">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {Array.from({ length: startPad }).map((_, i) => (
          <div key={`pad-${i}`} className="min-h-[90px] sm:min-h-[110px] border-b border-r border-slate-50 bg-slate-50/50" />
        ))}
        {days.map((day, idx) => {
          const dayContents = filtered.filter((c) => c.date && isSameDay(new Date(c.date), day));
          const isLastCol = (startPad + idx) % 7 === 6;
          return (
            <div key={day.toISOString()}
              className={`min-h-[90px] sm:min-h-[110px] border-b border-slate-100 flex flex-col ${!isLastCol ? "border-r" : ""} bg-white`}>
              <div className="px-1.5 pt-1.5 pb-0.5">
                <span className={`text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full ${isToday(day) ? "text-white" : "text-slate-500"}`}
                  style={isToday(day) ? { background: "#e67efa" } : {}}>
                  {format(day, "d")}
                </span>
              </div>
              <div className="flex-1 px-1 pb-1 space-y-0.5 overflow-hidden">
                {dayContents.slice(0, 3).map((item) => {
                  const src = getThumbnailSrc(item.mediaFiles, item.mediaUrl);
                  return (
                    <Link key={item.id} href={`/dashboard/content/${item.id}`}
                      className="flex items-center gap-1 rounded-md overflow-hidden hover:opacity-80 transition-opacity group"
                      style={{ background: `${STATUS_DOT[item.status]}18`, border: `1px solid ${STATUS_DOT[item.status]}33` }}>
                      {src ? (
                        <div className="w-7 h-7 flex-shrink-0 overflow-hidden rounded-sm">
                          {src.match(/\.(jpg|jpeg|png|gif|webp|avif)$/i) || src.startsWith("/uploads/") ? (
                            <img src={src} alt="" className="w-full h-full object-cover" />
                          ) : getYoutubeThumbnail(src) ? (
                            <img src={getYoutubeThumbnail(src)!} alt="" className="w-full h-full object-cover" />
                          ) : getDriveThumbnail(src) ? (
                            <img src={getDriveThumbnail(src)!} alt="" className="w-full h-full object-cover"
                              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-200">
                              <Video className="w-3 h-3 text-slate-400" />
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="w-7 h-7 flex-shrink-0 rounded-sm flex items-center justify-center"
                          style={{ background: `${STATUS_DOT[item.status]}33` }}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: STATUS_DOT[item.status] }} />
                        </div>
                      )}
                      <div className="flex-1 min-w-0 hidden sm:flex items-center gap-1 pr-1 overflow-hidden">
                        <span className="text-xs font-medium truncate flex-1" style={{ color: "#1a0d2c" }}>
                          {item.title}
                        </span>
                        {item.scheduledAt && (
                          <span className="text-xs font-semibold flex-shrink-0" style={{ color: STATUS_DOT[item.status] }}>
                            {format(new Date(item.scheduledAt), "HH:mm")}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
                {dayContents.length > 3 && (
                  <p className="text-xs text-slate-400 pl-1">+{dayContents.length - 3} mais</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {monthContents.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 gap-3 border-t border-slate-50">
          <p className="text-slate-400 text-sm">Nenhum conteúdo agendado para este mês.</p>
          {isAdmin && (
            <a href="/dashboard/admin/content/new"
              className="px-4 py-2 rounded-lg text-sm font-semibold text-[#1a0d2c] transition-opacity hover:opacity-80"
              style={{ background: "#e67efa" }}>
              + Novo Conteúdo
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export default function ContentListV2({ contents, isAdmin, isCollaborator, clients, page, totalPages, total }: Props) {
  const isInternal = isAdmin || isCollaborator;
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialClient = searchParams.get("client") || "";
  const [activeClientId, setActiveClientId] = useState<string>(initialClient);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"list" | "calendar">("list");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [tabsScrollState, setTabsScrollState] = useState({ left: false, right: false });
  const menuRef = useRef<HTMLDivElement>(null);

  const [rescheduleItem, setRescheduleItem] = useState<Content | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteItem, setDeleteItem] = useState<Content | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [confirmNotify, setConfirmNotify] = useState(false);
  const [notifyLoading, setNotifyLoading] = useState(false);

  function toggleSelect(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === filtered.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map(c => c.id)));
  }

  async function submitBulkDelete() {
    if (selectedIds.size === 0) return;
    setActionLoading(true);
    try {
      await Promise.all(
        Array.from(selectedIds).map(id =>
          fetch(`/api/content/${id}`, { method: "DELETE" })
        )
      );
      setSelectedIds(new Set());
      setConfirmBulkDelete(false);
      showToast(`${selectedIds.size} conteúdo(s) eliminado(s).`, "success");
      router.refresh();
    } catch {
      showToast("Erro ao eliminar conteúdos.", "error");
    } finally {
      setActionLoading(false);
    }
  }

  async function submitNotifyClient() {
    if (selectedIds.size === 0) return;
    setNotifyLoading(true);
    try {
      const res = await fetch("/api/notifications/notify-client", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentIds: Array.from(selectedIds) }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Erro ao notificar cliente.", "error");
        return;
      }
      setSelectedIds(new Set());
      setConfirmNotify(false);
      showToast(`Notificação enviada! ${data.notified} conteúdo(s) para ${data.clients} cliente(s).`, "success");
    } catch {
      showToast("Erro ao notificar cliente.", "error");
    } finally {
      setNotifyLoading(false);
    }
  }

  useEffect(() => {
    function onVisible() { if (!document.hidden) router.refresh(); }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  function updateTabsScroll() {
    const el = tabsRef.current;
    if (!el) return;
    setTabsScrollState({ left: el.scrollLeft > 4, right: el.scrollLeft < el.scrollWidth - el.clientWidth - 4 });
  }

  useEffect(() => {
    updateTabsScroll();
    const el = tabsRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateTabsScroll, { passive: true });
    window.addEventListener("resize", updateTabsScroll, { passive: true });
    return () => { el.removeEventListener("scroll", updateTabsScroll); window.removeEventListener("resize", updateTabsScroll); };
  }, [clients]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenMenuId(null);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const selectClient = useCallback((id: string) => {
    setActiveClientId(id);
    const params = new URLSearchParams(window.location.search);
    params.set("client", id);
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [router]);

  const goToPage = useCallback((p: number) => {
    const params = new URLSearchParams(window.location.search);
    params.set("page", String(p));
    router.push(`?${params.toString()}`, { scroll: false });
  }, [router]);

  const filtered = contents.filter((c) => {
    if (isInternal && activeClientId && c.user.id !== activeClientId) return false;
    if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
    if (search && !c.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  function openReschedule(item: Content) {
    setOpenMenuId(null);
    const d = item.date ? new Date(item.date) : new Date();
    setRescheduleDate(format(d, "yyyy-MM-dd"));
    setRescheduleTime(item.scheduledAt ? format(new Date(item.scheduledAt), "HH:mm") : "");
    setRescheduleItem(item);
  }

  async function submitReschedule() {
    if (!rescheduleItem || !rescheduleDate) return;
    setActionLoading(true);
    try {
      const newDate = new Date(rescheduleDate + "T12:00:00");
      const newScheduledAt = rescheduleTime ? new Date(`${rescheduleDate}T${rescheduleTime}:00`) : null;
      const res = await fetch(`/api/content/${rescheduleItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: newDate.toISOString(), ...(newScheduledAt ? { scheduledAt: newScheduledAt.toISOString() } : {}) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Erro ao reagendar conteúdo. Tente novamente.", "error");
        return;
      }
      setRescheduleItem(null);
      showToast("Conteúdo reagendado.", "success");
      router.refresh();
    } catch {
      showToast("Erro ao reagendar conteúdo. Verifique sua ligação e tente novamente.", "error");
    } finally {
      setActionLoading(false);
    }
  }

  async function submitDelete() {
    if (!deleteItem) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/content/${deleteItem.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Erro ao eliminar conteúdo. Tente novamente.", "error");
        return;
      }
      setDeleteItem(null);
      showToast("Conteúdo eliminado.", "success");
      router.refresh();
    } catch {
      showToast("Erro ao eliminar conteúdo. Verifique sua ligação e tente novamente.", "error");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div ref={menuRef}>
      {/* Client filter + selected client name */}
      {isInternal && clients.length > 0 && (
        <div className="mb-5">
          {activeClientId && (
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg font-bold" style={{ color: "#1a0d2c" }}>
                {clients.find(c => c.id === activeClientId)?.name ?? "Cliente"}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full font-bold" style={{ background: "#e67efa", color: "#1a0d2c" }}>
                {contents.filter(c => c.user.id === activeClientId).length} conteúdos
              </span>
              <button onClick={() => selectClient("")}
                className="ml-1 p-1 rounded-lg hover:bg-slate-100 transition-colors" title="Limpar filtro">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <select
              value={activeClientId}
              onChange={(e) => selectClient(e.target.value)}
              className="px-3 py-2 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#e67efa] min-w-[180px]"
              style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.08)" }}
            >
              <option value="">Todos os clientes ({contents.length})</option>
              {clients.map((client) => {
                const count = contents.filter((c) => c.user.id === client.id).length;
                return (
                  <option key={client.id} value={client.id}>
                    {client.name} ({count})
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      )}

      {/* Filters + view toggle */}
      <div className="flex flex-wrap gap-3 mb-4 items-center">
        <div className="flex items-center gap-2 flex-1 min-w-48 rounded-xl px-3 py-2"
          style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.08)" }}>
          <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <input type="text" placeholder="Buscar conteúdo..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="flex-1 text-sm focus:outline-none bg-transparent" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 rounded-xl text-sm focus:outline-none"
          style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.08)" }}>
          {(isInternal ? STATUS_OPTS_INTERNAL : STATUS_OPTS_CLIENT).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>

        <div className="flex rounded-xl overflow-hidden flex-shrink-0" style={{ border: "1px solid rgba(0,0,0,0.08)" }}>
          <button onClick={() => setView("list")}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors"
            style={view === "list" ? { background: "#1a0d2c", color: "#ffffff" } : { color: "#94a3b8", background: "#fff" }}>
            <LayoutGrid className="w-4 h-4" />
            <span className="hidden sm:inline">Cards</span>
          </button>
          <button onClick={() => setView("calendar")}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors border-l"
            style={view === "calendar" ? { background: "#1a0d2c", color: "#ffffff" } : { color: "#94a3b8", background: "#fff", borderColor: "rgba(0,0,0,0.08)" }}>
            <Calendar className="w-4 h-4" />
            <span className="hidden sm:inline">Calendário</span>
          </button>
        </div>
      </div>

      {/* Calendar view */}
      {view === "calendar" && <CalendarView filtered={filtered} isAdmin={isAdmin} />}

      {/* Bulk actions bar */}
      {isAdmin && selectedIds.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl mb-2"
          style={{ background: "#1a0d2c" }}>
          <span className="text-sm font-semibold text-white">
            {selectedIds.size} selecionado{selectedIds.size !== 1 ? "s" : ""}
          </span>
          <button onClick={() => setConfirmNotify(true)}
            className="flex items-center gap-1.5 text-sm font-semibold transition-colors px-3 py-1.5 rounded-lg"
            style={{ background: "#e67efa", color: "#1a0d2c" }}>
            <Send className="w-4 h-4" /> Notificar cliente
          </button>
          <button onClick={() => setConfirmBulkDelete(true)}
            className="flex items-center gap-1.5 text-red-400 hover:text-red-300 text-sm transition-colors px-3 py-1 rounded-lg hover:bg-red-900/30">
            <Trash2 className="w-4 h-4" /> Excluir selecionados
          </button>
          <button onClick={() => setSelectedIds(new Set())}
            className="ml-auto text-xs text-white/50 hover:text-white transition-colors">
            Limpar seleção
          </button>
        </div>
      )}

      {/* Card list view */}
      {view === "list" && (
        <div className="flex flex-col gap-2">
          {isAdmin && filtered.length > 0 && (
            <label className="flex items-center gap-2 px-2 py-1 text-xs text-slate-400 cursor-pointer select-none">
              <input type="checkbox"
                checked={selectedIds.size === filtered.length && filtered.length > 0}
                onChange={toggleSelectAll}
                className="rounded" style={{ accentColor: "#e67efa", width: 14, height: 14 }} />
              Selecionar todos
            </label>
          )}
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-xl"
              style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.06)" }}>
              <FileText className="w-10 h-10 text-slate-200" />
              {contents.length === 0 && isAdmin ? (
                <>
                  <p className="text-base text-slate-500 font-medium">Ainda não há conteúdos.</p>
                  <p className="text-sm text-slate-400">Crie o primeiro conteúdo para começar.</p>
                  <a href="/dashboard/admin/content/new"
                    className="mt-1 px-4 py-2 rounded-xl text-sm font-semibold text-[#1a0d2c] transition-opacity hover:opacity-80"
                    style={{ background: "#e67efa" }}>
                    + Novo Conteúdo
                  </a>
                </>
              ) : (
                <>
                  <p className="text-base text-slate-500">Nenhum conteúdo encontrado</p>
                  <p className="text-sm text-slate-400">Tente ajustar os filtros</p>
                </>
              )}
            </div>
          ) : (
            filtered.map((item) => (
              <div key={item.id} className="relative group">
                <div
                  className="flex items-start gap-3 p-4 rounded-xl cursor-pointer transition-all"
                  style={{
                    background: selectedIds.has(item.id) ? "#f0f4ff" : "#ffffff",
                    border: selectedIds.has(item.id) ? "1px solid #e67efa" : "1px solid rgba(0,0,0,0.06)",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    transform: "translateY(0)",
                    transition: "transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
                    (e.currentTarget as HTMLDivElement).style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
                    (e.currentTarget as HTMLDivElement).style.boxShadow = "0 1px 3px rgba(0,0,0,0.04)";
                  }}
                  onClick={() => router.push(`/dashboard/content/${item.id}`)}
                >
                  {isAdmin && (
                    <input type="checkbox"
                      checked={selectedIds.has(item.id)}
                      onChange={(e) => { e.stopPropagation(); toggleSelect(item.id); }}
                      onClick={e => e.stopPropagation()}
                      className="rounded flex-shrink-0 mt-1 cursor-pointer"
                      style={{ accentColor: "#e67efa", width: 16, height: 16 }} />
                  )}
                  <ThumbnailV2 mediaFiles={item.mediaFiles} mediaUrl={item.mediaUrl} type={item.type} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-[#1a0d2c] text-sm leading-snug line-clamp-2 flex-1 group-hover:text-[#c44de0] transition-colors">
                        {item.title}
                      </p>
                      <StatusBadgeV2 status={item.status} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {item.type && (
                        <span className="text-xs text-slate-400">{item.type}</span>
                      )}
                      {item.pillar && (
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{ background: "rgba(230,127,250,0.12)", color: "#c44de0" }}>
                          {item.pillar}
                        </span>
                      )}
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {item.date ? format(new Date(item.date), "dd MMM yyyy", { locale: ptBR }) : "Sem data"}
                      </span>
                      {item.networks.split(",").slice(0, 2).map((n) => (
                        <span key={n} className="text-xs px-1.5 py-0.5 rounded-md font-medium"
                          style={{ background: "rgba(0,0,0,0.05)", color: "#6b7280" }}>
                          {n.trim()}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-3 mt-2">
                      {isAdmin && (
                        <span className="text-xs text-slate-400">{item.user.name}</span>
                      )}
                      {item.comments.length > 0 && (
                        <span className="flex items-center gap-1 text-xs text-slate-400">
                          <MessageSquare className="w-3 h-3" />
                          {item.comments.length}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 3-dot menu */}
                  {isInternal && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuId(openMenuId === item.id ? null : item.id);
                      }}
                      className="flex-shrink-0 p-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      style={{ color: "#9ca3af" }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(0,0,0,0.05)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Dropdown */}
                {isInternal && openMenuId === item.id && (
                  <div
                    className="absolute right-4 top-full mt-1 z-50 rounded-xl py-1 w-44"
                    style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 4px 20px rgba(0,0,0,0.10)" }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button onClick={() => openReschedule(item)}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                      <CalendarClock className="w-4 h-4 text-slate-400" />
                      Reagendar
                    </button>
                    {isAdmin && (
                      <button onClick={() => { setOpenMenuId(null); setDeleteItem(item); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors">
                        <Trash2 className="w-4 h-4" />
                        Excluir
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Pagination */}
      {view === "list" && totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <p className="text-sm text-slate-400">
            {Math.min((page - 1) * 50 + 1, total)}–{Math.min(page * 50, total)} de {total} conteúdos
          </p>
          <div className="flex items-center gap-2">
            <button onClick={() => goToPage(page - 1)} disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-2 rounded-xl text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ border: "1px solid rgba(0,0,0,0.08)", background: "#fff", color: "#374151" }}>
              <ChevronLeft className="w-4 h-4" /> Anterior
            </button>
            <span className="text-sm text-slate-500 px-2">{page} / {totalPages}</span>
            <button onClick={() => goToPage(page + 1)} disabled={page >= totalPages}
              className="flex items-center gap-1 px-3 py-2 rounded-xl text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ border: "1px solid rgba(0,0,0,0.08)", background: "#fff", color: "#374151" }}>
              Próxima <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Reschedule modal */}
      {rescheduleItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="rounded-2xl p-6 w-full max-w-sm shadow-2xl" style={{ background: "#fff" }}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-[#1a0d2c]">Reagendar conteúdo</h3>
              <button onClick={() => setRescheduleItem(null)} className="p-1 rounded-lg hover:bg-slate-100 transition-colors text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-4 line-clamp-2">{rescheduleItem.title}</p>
            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">Nova data</label>
                <input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm focus:outline-none"
                  style={{ border: "1px solid rgba(0,0,0,0.10)", background: "#f5f4f8" }} />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">Horário (opcional)</label>
                <input type="time" value={rescheduleTime} onChange={(e) => setRescheduleTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm focus:outline-none"
                  style={{ border: "1px solid rgba(0,0,0,0.10)", background: "#f5f4f8" }} />
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button onClick={() => setRescheduleItem(null)}
                className="flex-1 px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                style={{ border: "1px solid rgba(0,0,0,0.08)" }}>
                Cancelar
              </button>
              <button onClick={submitReschedule} disabled={actionLoading || !rescheduleDate}
                className="flex-1 px-4 py-2 rounded-xl text-sm font-semibold text-[#1a0d2c] transition-opacity hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ background: "#e67efa" }}>
                {actionLoading && <LoopSpinner className="w-4 h-4" />}
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk delete confirmation */}
      {confirmBulkDelete && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="rounded-2xl p-6 w-full max-w-sm shadow-2xl" style={{ background: "#fff" }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#1a0d2c]">Excluir conteúdos</h3>
              <button onClick={() => setConfirmBulkDelete(false)} className="p-1 rounded-lg hover:bg-slate-100 transition-colors text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-1">Tem certeza que deseja excluir:</p>
            <p className="text-sm font-medium text-[#1a0d2c] mb-5">{selectedIds.size} conteúdo{selectedIds.size !== 1 ? "s" : ""}</p>
            <p className="text-xs text-slate-400 mb-5">Esta ação não pode ser desfeita.</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmBulkDelete(false)}
                className="flex-1 px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                style={{ border: "1px solid rgba(0,0,0,0.08)" }}>
                Cancelar
              </button>
              <button onClick={submitBulkDelete} disabled={actionLoading}
                className="flex-1 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                {actionLoading && <LoopSpinner className="w-4 h-4" />}
                Excluir {selectedIds.size}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notify client confirmation */}
      {confirmNotify && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="rounded-2xl p-6 w-full max-w-sm shadow-2xl" style={{ background: "#fff" }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#1a0d2c]">Notificar cliente</h3>
              <button onClick={() => setConfirmNotify(false)} className="p-1 rounded-lg hover:bg-slate-100 transition-colors text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-1">O cliente será notificado sobre:</p>
            <p className="text-sm font-medium text-[#1a0d2c] mb-2">{selectedIds.size} conteúdo{selectedIds.size !== 1 ? "s" : ""}</p>
            <p className="text-xs text-slate-400 mb-5">
              Será enviada uma única notificação agrupada (in-app + email + WhatsApp).
            </p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmNotify(false)}
                className="flex-1 px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                style={{ border: "1px solid rgba(0,0,0,0.08)" }}>
                Cancelar
              </button>
              <button onClick={submitNotifyClient} disabled={notifyLoading}
                className="flex-1 px-4 py-2 rounded-xl text-sm font-semibold text-[#1a0d2c] transition-opacity hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ background: "#e67efa" }}>
                {notifyLoading && <LoopSpinner className="w-4 h-4" />}
                <Send className="w-4 h-4" />
                Enviar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="rounded-2xl p-6 w-full max-w-sm shadow-2xl" style={{ background: "#fff" }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#1a0d2c]">Excluir conteúdo</h3>
              <button onClick={() => setDeleteItem(null)} className="p-1 rounded-lg hover:bg-slate-100 transition-colors text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-1">Tem certeza que deseja excluir:</p>
            <p className="text-sm font-medium text-[#1a0d2c] mb-5 line-clamp-2">{deleteItem.title}</p>
            <p className="text-xs text-slate-400 mb-5">Esta ação não pode ser desfeita.</p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteItem(null)}
                className="flex-1 px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                style={{ border: "1px solid rgba(0,0,0,0.08)" }}>
                Cancelar
              </button>
              <button onClick={submitDelete} disabled={actionLoading}
                className="flex-1 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                {actionLoading && <LoopSpinner className="w-4 h-4" />}
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
