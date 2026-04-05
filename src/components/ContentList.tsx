"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval,
  getDay, isSameDay, addMonths, subMonths, isToday,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { STATUS_LABELS, STATUS_COLORS } from "@/lib/utils";
import { showToast } from "@/lib/toast";
import {
  MessageSquare, Calendar, Search, FileText, Image, Video, List,
  ChevronLeft, ChevronRight, MoreHorizontal, CalendarClock, Trash2, X, Loader2,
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
  { value: "ALL", label: "Todos" }, { value: "PENDING", label: "Em análise" },
  { value: "APPROVED", label: "Aprovados" }, { value: "SCHEDULED", label: "Programados" },
  { value: "PUBLISHED", label: "Publicados" }, { value: "REJECTED", label: "Reprovados" },
];

const STATUS_OPTS_CLIENT = [
  { value: "ALL", label: "Todos" }, { value: "CLIENT_REVIEW", label: "Em análise" },
  { value: "CLIENT_APPROVED", label: "Aprovados" }, { value: "SCHEDULED", label: "Programados" },
  { value: "PUBLISHED", label: "Publicados" }, { value: "REJECTED", label: "Não aprovados" },
];

const STATUS_DOT: Record<string, string> = {
  PENDING: "#f59e0b",
  APPROVED: "#10b981",
  SCHEDULED: "#3b82f6",
  PUBLISHED: "#8b5cf6",
  REJECTED: "#ef4444",
  CLIENT_REVIEW: "#8b5cf6",
  CLIENT_APPROVED: "#10b981",
  CLIENT_REJECTED: "#ef4444",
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

function Thumbnail({ mediaFiles, mediaUrl, type }: { mediaFiles: string; mediaUrl: string | null; type: string | null }) {
  const src = getThumbnailSrc(mediaFiles, mediaUrl);

  if (src && typeof src === "string") {
    const ytThumb = getYoutubeThumbnail(src);
    if (ytThumb) {
      return (
        <div className="relative w-[120px] h-[68px] flex-shrink-0 rounded-lg overflow-hidden bg-slate-900">
          <img src={ytThumb} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <Video className="w-5 h-5 text-white drop-shadow" />
          </div>
        </div>
      );
    }
    if (src.match(/\.(mp4|mov|webm|avi)$/i)) {
      return (
        <div className="relative w-[120px] h-[68px] flex-shrink-0 rounded-lg overflow-hidden bg-slate-900">
          <video src={src} className="w-full h-full object-cover" muted preload="metadata" />
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <Video className="w-5 h-5 text-white" />
          </div>
        </div>
      );
    }
    if (src.match(/\.(jpg|jpeg|png|gif|webp|avif)$/i) || src.startsWith("/uploads/")) {
      return (
        <div className="w-[120px] h-[68px] flex-shrink-0 rounded-lg overflow-hidden bg-slate-100">
          <img src={src} alt="" className="w-full h-full object-cover" />
        </div>
      );
    }
    const driveThumb = getDriveThumbnail(src);
    if (driveThumb) {
      return (
        <div className="relative w-[120px] h-[68px] flex-shrink-0 rounded-lg overflow-hidden bg-slate-900">
          <img src={driveThumb} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <Video className="w-5 h-5 text-white drop-shadow" />
          </div>
        </div>
      );
    }
    return (
      <div className="w-[120px] h-[68px] flex-shrink-0 rounded-lg bg-slate-800 flex items-center justify-center">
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
    <div className="w-[120px] h-[68px] flex-shrink-0 rounded-lg bg-slate-100 flex items-center justify-center">
      {icon}
    </div>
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
    <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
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
          <div key={d} className="py-2 text-center text-xs font-semibold text-slate-400 uppercase tracking-wide">
            {d}
          </div>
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

export default function ContentList({ contents, isAdmin, isCollaborator, clients, page, totalPages, total }: Props) {
  const isInternal = isAdmin || isCollaborator;
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialClient = searchParams.get("client") || "";
  const [activeClientId, setActiveClientId] = useState<string>(initialClient);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"list" | "calendar">("list");

  // Refresh when user returns to this tab so statuses are always up-to-date
  useEffect(() => {
    function onVisible() { if (!document.hidden) router.refresh(); }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  // 3-dot menu state
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [tabsScrollState, setTabsScrollState] = useState({ left: false, right: false });

  function updateTabsScroll() {
    const el = tabsRef.current;
    if (!el) return;
    setTabsScrollState({
      left: el.scrollLeft > 4,
      right: el.scrollLeft < el.scrollWidth - el.clientWidth - 4,
    });
  }

  useEffect(() => {
    updateTabsScroll();
    const el = tabsRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateTabsScroll, { passive: true });
    window.addEventListener("resize", updateTabsScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", updateTabsScroll);
      window.removeEventListener("resize", updateTabsScroll);
    };
  }, [clients]);
  const menuRef = useRef<HTMLDivElement>(null);

  // Reschedule modal state
  const [rescheduleItem, setRescheduleItem] = useState<Content | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Delete confirmation state
  const [deleteItem, setDeleteItem] = useState<Content | null>(null);

  // Close menu on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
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
      const newScheduledAt = rescheduleTime
        ? new Date(`${rescheduleDate}T${rescheduleTime}:00`)
        : null;
      const res = await fetch(`/api/content/${rescheduleItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: newDate.toISOString(),
          ...(newScheduledAt ? { scheduledAt: newScheduledAt.toISOString() } : {}),
        }),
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

  const gridCols = isInternal
    ? "1fr 140px 110px 100px 60px 44px"
    : "1fr 140px 110px 100px 60px";

  return (
    <div>
      {/* Client tabs */}
      {isInternal && clients.length > 0 && (
        <div className="mb-6 border-b border-slate-100">
          <div className="relative">
            {/* Left fade */}
            {tabsScrollState.left && (
              <div className="absolute left-0 top-0 bottom-0 w-8 z-10 pointer-events-none"
                style={{ background: "linear-gradient(to right, white, transparent)" }} />
            )}
            {/* Right fade */}
            {tabsScrollState.right && (
              <div className="absolute right-0 top-0 bottom-0 w-8 z-10 pointer-events-none"
                style={{ background: "linear-gradient(to left, white, transparent)" }} />
            )}
          <div ref={tabsRef} className="flex gap-1 overflow-x-auto pb-0 scrollbar-hide">
            {/* "Todos" tab */}
            <button onClick={() => selectClient("")}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-all border-b-2 -mb-px"
              style={activeClientId === ""
                ? { borderBottomColor: "#e67efa", color: "#1a0d2c", background: "rgba(230,127,250,0.06)" }
                : { borderBottomColor: "transparent", color: "#94a3b8" }
              }>
              Todos
              <span className="text-xs px-1.5 py-0.5 rounded-full font-bold"
                style={activeClientId === "" ? { background: "#e67efa", color: "#1a0d2c" } : { background: "#f1f5f9", color: "#94a3b8" }}>
                {contents.length}
              </span>
            </button>
            {clients.map((client) => {
              const count = contents.filter((c) => c.user.id === client.id).length;
              const active = activeClientId === client.id;
              return (
                <button key={client.id} onClick={() => selectClient(client.id)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-all border-b-2 -mb-px"
                  style={active
                    ? { borderBottomColor: "#e67efa", color: "#1a0d2c", background: "rgba(230,127,250,0.06)" }
                    : { borderBottomColor: "transparent", color: "#94a3b8" }
                  }>
                  {client.name}
                  <span className="text-xs px-1.5 py-0.5 rounded-full font-bold"
                    style={active ? { background: "#e67efa", color: "#1a0d2c" } : { background: "#f1f5f9", color: "#94a3b8" }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          </div>
        </div>
      )}

      {/* Filters + view toggle */}
      <div className="flex flex-wrap gap-3 mb-4 items-center">
        <div className="flex items-center gap-2 flex-1 min-w-48 border border-slate-200 rounded-lg px-3 py-2 bg-white">
          <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <input type="text" placeholder="Buscar conteúdo..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="flex-1 text-sm focus:outline-none bg-transparent" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none bg-white">
          {(isInternal ? STATUS_OPTS_INTERNAL : STATUS_OPTS_CLIENT).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>

        <div className="flex rounded-lg border border-slate-200 overflow-hidden bg-white flex-shrink-0">
          <button onClick={() => setView("list")}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors"
            style={view === "list" ? { background: "#1a0d2c", color: "#ffffff" } : { color: "#94a3b8" }}>
            <List className="w-4 h-4" />
            <span className="hidden sm:inline">Lista</span>
          </button>
          <button onClick={() => setView("calendar")}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors border-l border-slate-200"
            style={view === "calendar" ? { background: "#1a0d2c", color: "#ffffff" } : { color: "#94a3b8" }}>
            <Calendar className="w-4 h-4" />
            <span className="hidden sm:inline">Calendário</span>
          </button>
        </div>
      </div>

      {/* Calendar view */}
      {view === "calendar" && <CalendarView filtered={filtered} isAdmin={isAdmin} />}

      {/* List view */}
      {view === "list" && (
        <div className="bg-white rounded-xl border border-slate-100" ref={menuRef}>
          <div className="hidden sm:grid border-b border-slate-100 px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wide"
            style={{ gridTemplateColumns: gridCols }}>
            <span>Conteúdo</span>
            <span>Estado</span>
            <span>Data</span>
            <span>Redes</span>
            <span className="text-center"><MessageSquare className="w-3.5 h-3.5 inline" /></span>
            {isInternal && <span />}
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-16 text-slate-400 flex flex-col items-center gap-3">
              <FileText className="w-10 h-10 text-slate-200" />
              {contents.length === 0 && isAdmin ? (
                <>
                  <p className="text-base text-slate-500 font-medium">Ainda não há conteúdos.</p>
                  <p className="text-sm">Crie o primeiro conteúdo para começar.</p>
                  <a href="/dashboard/admin/content/new"
                    className="mt-1 px-4 py-2 rounded-lg text-sm font-semibold text-[#1a0d2c] transition-opacity hover:opacity-80"
                    style={{ background: "#e67efa" }}>
                    + Novo Conteúdo
                  </a>
                </>
              ) : (
                <>
                  <p className="text-base">Nenhum conteúdo encontrado</p>
                  <p className="text-sm">Tente ajustar os filtros</p>
                </>
              )}
            </div>
          ) : (
            filtered.map((item, idx) => (
              <div key={item.id} className="relative">
                <div
                  className="flex sm:grid items-center gap-4 px-4 py-3 transition-colors hover:bg-slate-50 group cursor-pointer"
                  style={{
                    gridTemplateColumns: gridCols,
                    borderTop: idx === 0 ? "none" : "1px solid #f8fafc",
                  }}
                  onClick={() => router.push(`/dashboard/content/${item.id}`)}
                >
                  {/* Thumbnail + title */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Thumbnail mediaFiles={item.mediaFiles} mediaUrl={item.mediaUrl} type={item.type} />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#1a0d2c] text-sm line-clamp-2 group-hover:text-[#c44de0] transition-colors">
                        {item.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {item.type && <span className="text-xs text-slate-400">{item.type}</span>}
                        {item.pillar && (
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                            style={{ background: "rgba(230,127,250,0.12)", color: "#c44de0" }}>
                            {item.pillar}
                          </span>
                        )}
                      </div>
                      {/* Mobile info */}
                      <div className="flex sm:hidden items-center gap-2 mt-2 flex-wrap">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${STATUS_COLORS[item.status]}`}>
                          {STATUS_LABELS[item.status]}
                        </span>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {item.date ? format(new Date(item.date), "dd MMM", { locale: ptBR }) : "Sem data"}
                        </span>
                        {item.networks.split(",").slice(0, 2).map((n) => (
                          <span key={n} className="text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">{n.trim()}</span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="hidden sm:flex items-center">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${STATUS_COLORS[item.status]}`}>
                      {STATUS_LABELS[item.status]}
                    </span>
                  </div>

                  {/* Date */}
                  <div className="hidden sm:flex items-center gap-1.5 text-sm text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />
                    {item.date ? format(new Date(item.date), "dd MMM yyyy", { locale: ptBR }) : "Sem data"}
                  </div>

                  {/* Networks */}
                  <div className="hidden sm:flex items-center gap-1 flex-wrap">
                    {item.networks.split(",").slice(0, 2).map((n) => (
                      <span key={n} className="text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">{n.trim()}</span>
                    ))}
                  </div>

                  {/* Comments */}
                  <div className="hidden sm:flex items-center justify-center text-sm text-slate-400">
                    {item.comments.length > 0 ? item.comments.length : <span className="text-slate-200">—</span>}
                  </div>

                  {/* 3-dot menu button */}
                  {isInternal && (
                    <div className="flex items-center justify-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(openMenuId === item.id ? null : item.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Dropdown menu */}
                {isInternal && openMenuId === item.id && (
                  <div
                    className="absolute right-4 top-full mt-1 z-50 bg-white rounded-xl shadow-lg border border-slate-100 py-1 w-44"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => openReschedule(item)}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <CalendarClock className="w-4 h-4 text-slate-400" />
                      Reagendar
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => { setOpenMenuId(null); setDeleteItem(item); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                      >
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
            <button
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" /> Anterior
            </button>
            <span className="text-sm text-slate-500 px-2">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => goToPage(page + 1)}
              disabled={page >= totalPages}
              className="flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Próxima <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Reschedule modal */}
      {rescheduleItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-[#1a0d2c] text-base">Reagendar conteúdo</h2>
              <button onClick={() => setRescheduleItem(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-4 line-clamp-2">{rescheduleItem.title}</p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">Nova data</label>
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]/40"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">Hora de publicação</label>
                <input
                  type="time"
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]/40"
                />
              </div>
            </div>

            <div className="flex gap-2 mt-5">
              <button
                onClick={() => setRescheduleItem(null)}
                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={submitReschedule}
                disabled={!rescheduleDate || actionLoading}
                className="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ background: "#e67efa", color: "#1a0d2c" }}
              >
                {actionLoading ? <LoopSpinner className="w-4 h-4" /> : <CalendarClock className="w-4 h-4" />}
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-[#1a0d2c] text-base">Excluir conteúdo</h2>
              <button onClick={() => setDeleteItem(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-1">Tem certeza que deseja excluir:</p>
            <p className="text-sm font-medium text-[#1a0d2c] mb-5 line-clamp-2">"{deleteItem.title}"</p>
            <p className="text-xs text-red-500 mb-5">Esta ação não pode ser desfeita.</p>

            <div className="flex gap-2">
              <button
                onClick={() => setDeleteItem(null)}
                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={submitDelete}
                disabled={actionLoading}
                className="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-50 bg-red-500 text-white"
              >
                {actionLoading ? <LoopSpinner className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
