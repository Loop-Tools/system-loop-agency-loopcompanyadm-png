"use client";
import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { Menu, Bell, AtSign, LayoutDashboard, FileText, Kanban, ListTodo, Users, Moon, Sun, Target, CheckCheck, XCircle, RefreshCw, Clock, ExternalLink, X, Send, MessageCircle as MessageCircleIcon } from "lucide-react";
import { useTheme } from "@/lib/theme";
import SidebarV2 from "./SidebarV2";
import Link from "next/link";
import Logo from "./Logo";
import ToastContainerV2 from "./ToastContainerV2";
import SupportChat from "./SupportChat";
import { MessageCircle } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import LoopSpinner from "./LoopSpinner";
import { useSSE } from "@/hooks/useSSE";

interface Props {
  user: { name?: string; email?: string; role: string; avatar?: string | null };
  unreadCount: number;
  children: React.ReactNode;
}

function getBottomNav(role: string) {
  const isAdmin = role === "ADMIN" || role === "DIRECTOR";
  const isCollaborator = role === "COLLABORATOR";
  const isClient = role === "CLIENT";

  if (isClient) return [
    { href: "/dashboard",               icon: LayoutDashboard, label: "Home" },
    { href: "/dashboard/content",       icon: FileText,         label: "Conteúdos" },
    { href: "/dashboard/notifications", icon: Bell,             label: "Alertas",   badge: true },
  ];

  if (isCollaborator) return [
    { href: "/dashboard",               icon: LayoutDashboard, label: "Home" },
    { href: "/dashboard/my-tasks",      icon: ListTodo,         label: "Tarefas" },
    { href: "/dashboard/notifications", icon: Bell,             label: "Alertas",   badge: true },
  ];

  if (role === "COMERCIAL") return [
    { href: "/dashboard",               icon: LayoutDashboard, label: "Home" },
    { href: "/dashboard/crm",           icon: Target,           label: "CRM" },
    { href: "/dashboard/my-tasks",      icon: ListTodo,         label: "Tarefas" },
    { href: "/dashboard/notifications", icon: Bell,             label: "Alertas",   badge: true },
  ];

  // Admin / Director
  return [
    { href: "/dashboard",               icon: LayoutDashboard, label: "Home" },
    { href: "/dashboard/my-tasks",      icon: ListTodo,         label: "Tarefas" },
    { href: "/dashboard/operational",   icon: Kanban,           label: "Operacional" },
    { href: "/dashboard/admin",         icon: Users,            label: "Clientes" },
    { href: "/dashboard/notifications", icon: Bell,             label: "Alertas",   badge: true },
  ];
}

interface NotifItem {
  id: string; type: string; title: string; message: string;
  read: boolean; createdAt: string; link?: string | null;
  content: { id: string; title: string; user?: { id: string; name: string } } | null;
  task: { id: string; title: string; clientId: string; client?: { id: string; name: string } } | null;
  taskId?: string | null; clientId?: string | null;
}

interface MentionUser { id: string; name: string; email: string; avatar?: string | null; }
interface ReplyComment { id: string; text: string; createdAt: string; user: { id: string; name: string }; }

function InlineReply({ notification, onSent }: { notification: NotifItem; onSent: () => void }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [comments, setComments] = useState<ReplyComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [mentionUsers, setMentionUsers] = useState<MentionUser[]>([]);
  const [mentionDropdown, setMentionDropdown] = useState<MentionUser[]>([]);
  const [mentionIndex, setMentionIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isTask = !!notification.task || !!notification.taskId;
  const targetId = notification.task?.id || notification.taskId || notification.content?.id;

  useEffect(() => {
    if (!targetId) return;
    const ep = isTask ? `/api/tasks/${targetId}/comment` : `/api/content/${targetId}/comment`;
    fetch(ep).then(r => r.ok ? r.json() : [])
      .then(d => setComments(Array.isArray(d) ? d.slice(-6) : []))
      .catch(() => {}).finally(() => setLoading(false));
    fetch("/api/users/mentionable").then(r => r.json())
      .then(d => { if (Array.isArray(d)) setMentionUsers(d); }).catch(() => {});
  }, [targetId, isTask]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [comments]);

  function detectMention(val: string, cursor: number) {
    const before = val.slice(0, cursor);
    const match = before.match(/@([\w\u00C0-\u024F]*)$/);
    if (match) {
      const q = match[1].toLowerCase();
      setMentionDropdown(mentionUsers.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)).slice(0, 5));
      setMentionIndex(0);
    } else {
      setMentionDropdown([]);
    }
  }

  function insertMention(u: MentionUser) {
    if (!textareaRef.current) return;
    const cursor = textareaRef.current.selectionStart ?? text.length;
    const before = text.slice(0, cursor).replace(/@([\w\u00C0-\u024F]*)$/, `@${u.name} `);
    const after = text.slice(cursor);
    setText(before + after);
    setMentionDropdown([]);
    setTimeout(() => { textareaRef.current?.focus(); const p = before.length; textareaRef.current?.setSelectionRange(p, p); }, 0);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (mentionDropdown.length > 0) {
      if (e.key === "ArrowDown") { e.preventDefault(); setMentionIndex(i => Math.min(i + 1, mentionDropdown.length - 1)); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); setMentionIndex(i => Math.max(i - 1, 0)); return; }
      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); insertMention(mentionDropdown[mentionIndex]); return; }
      if (e.key === "Escape") { setMentionDropdown([]); return; }
    }
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  async function handleSend() {
    if (!text.trim() || !targetId) return;
    setSending(true);
    try {
      const ep = isTask ? `/api/tasks/${targetId}/comment` : `/api/content/${targetId}/comment`;
      const res = await fetch(ep, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: text.trim() }) });
      if (res.ok) {
        const c = await res.json();
        setComments(prev => [...prev, c]);
        setText("");
        onSent();
      }
    } finally { setSending(false); }
  }

  return (
    <div className="border-t" style={{ borderColor: "rgba(0,0,0,0.06)" }}>
      {/* Recent comments */}
      <div ref={scrollRef} className="px-4 pt-3 max-h-[160px] overflow-y-auto">
        {loading ? (
          <div className="flex items-center gap-2 py-2">
            <LoopSpinner className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-400">Carregando...</span>
          </div>
        ) : comments.length > 0 ? (
          <div className="space-y-2.5">
            {comments.map(c => (
              <div key={c.id} className="flex items-start gap-2">
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: "#1a0d2c", color: "#e67efa" }}>
                  {c.user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xs font-semibold text-slate-700">{c.user.name}</span>
                    <span className="text-[10px] text-slate-400">{format(new Date(c.createdAt), "dd/MM HH:mm", { locale: ptBR })}</span>
                  </div>
                  <p className="text-xs text-slate-600 break-words mt-0.5">{c.text}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-1">Sem comentários anteriores.</p>
        )}
      </div>

      {/* Reply input */}
      <div className="px-4 py-2.5">
        <div className="flex gap-2 items-end relative">
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={e => { setText(e.target.value); detectMention(e.target.value, e.target.selectionStart ?? e.target.value.length); }}
              onKeyDown={handleKeyDown}
              placeholder="Escrever resposta... (@ para mencionar)"
              rows={1}
              disabled={sending}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#e67efa] resize-none bg-white"
            />
            {mentionDropdown.length > 0 && (
              <div className="absolute bottom-full left-0 mb-1 bg-white rounded-lg shadow-lg border border-slate-100 py-1 w-52 z-50">
                {mentionDropdown.map((u, idx) => (
                  <button key={u.id} onClick={() => insertMention(u)}
                    className={`w-full flex items-center gap-2 px-3 py-1.5 text-sm text-left transition-colors ${idx === mentionIndex ? "bg-[#fdf6ff]" : "hover:bg-slate-50"}`}>
                    {u.avatar ? (
                      <img src={u.avatar} alt={u.name} className="w-5 h-5 rounded-full object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0" style={{ background: "#1a0d2c", color: "#e67efa" }}>
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="truncate">{u.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button onClick={handleSend} disabled={sending || !text.trim()}
            className="p-2 rounded-lg text-white disabled:opacity-40 transition-opacity flex-shrink-0"
            style={{ background: "#1a0d2c" }}>
            {sending ? <LoopSpinner className="w-4 h-4" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

const NOTIF_ICON: Record<string, React.ReactNode> = {
  REJECTION:     <XCircle className="w-5 h-5 text-red-500" />,
  REMINDER:      <Clock className="w-5 h-5 text-amber-500" />,
  REVISED:       <RefreshCw className="w-5 h-5 text-green-500" />,
  APPROVED:      <CheckCheck className="w-5 h-5 text-green-600" />,
  MENTION:       <AtSign className="w-5 h-5 text-[#e67efa]" />,
  TASK_APPROVAL: <CheckCheck className="w-5 h-5 text-blue-500" />,
};

export default function DashboardShellV2({ user, unreadCount: initialUnread, children }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    try { return localStorage.getItem("loop-sidebar-collapsed") === "true"; } catch { return false; }
  });
  const [unreadCount, setUnreadCount] = useState(initialUnread);
  const [mentionCount, setMentionCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifTab, setNotifTab] = useState<"unread" | "read" | "mentions">("unread");
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { theme, toggle: toggleTheme } = useTheme();

  // Poll unread count — pause when tab is hidden, fetch immediately on focus
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    function fetchUnread() {
      if (document.hidden) return;
      fetch("/api/notifications/unread-count").then(r => r.ok ? r.json() : null).then(d => {
        if (d && typeof d.count === "number") setUnreadCount(d.count);
        if (d && typeof d.mentionCount === "number") setMentionCount(d.mentionCount);
      }).catch(() => {});
    }
    function onVisibility() { if (!document.hidden) fetchUnread(); }
    fetchUnread();
    intervalId = setInterval(fetchUnread, 30000);
    document.addEventListener("visibilitychange", onVisibility);
    return () => { clearInterval(intervalId); document.removeEventListener("visibilitychange", onVisibility); };
  }, [pathname]);

  // Real-time: refresh notification count instantly via SSE
  useSSE({
    "notification": () => {
      fetch("/api/notifications/unread-count").then(r => r.ok ? r.json() : null).then(d => {
        if (d && typeof d.count === "number") setUnreadCount(d.count);
        if (d && typeof d.mentionCount === "number") setMentionCount(d.mentionCount);
      }).catch(() => {});
    },
    "content-updated": () => {
      fetch("/api/notifications/unread-count").then(r => r.ok ? r.json() : null).then(d => {
        if (d && typeof d.count === "number") setUnreadCount(d.count);
        if (d && typeof d.mentionCount === "number") setMentionCount(d.mentionCount);
      }).catch(() => {});
    },
  });

  useEffect(() => {
    setSidebarOpen(false);
    setNotifOpen(false);
  }, [pathname]);

  // Close notif popup on outside click
  useEffect(() => {
    if (!notifOpen) return;
    function onDown(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [notifOpen]);

  function toggleNotifPopup() {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) {
      setNotifLoading(true);
      fetch("/api/notifications").then(r => r.ok ? r.json() : []).then(data => {
        setNotifications(Array.isArray(data) ? data : []);
      }).catch(() => {}).finally(() => setNotifLoading(false));
    }
  }

  async function markNotifRead(id: string) {
    await fetch(`/api/notifications/${id}/read`, { method: "POST" });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    setUnreadCount(c => Math.max(0, c - 1));
  }

  async function markAllNotifRead() {
    await fetch("/api/notifications/read-all", { method: "POST" });
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
    setMentionCount(0);
  }

  function getNotifLink(n: NotifItem) {
    if (n.task) return `/dashboard/operational?clientId=${n.task.clientId}&taskId=${n.task.id}`;
    if (n.taskId && n.clientId) return `/dashboard/operational?clientId=${n.clientId}&taskId=${n.taskId}`;
    if (n.content) return `/dashboard/content/${n.content.id}`;
    if (n.link) return n.link;
    return null;
  }

  return (
    <div className="flex bg-[#f5f4f8] dark:bg-[#0f0a1a]" style={{ height: "100dvh" }}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <SidebarV2
        user={user}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => { const next = !v; try { localStorage.setItem("loop-sidebar-collapsed", String(next)); } catch {} return next; })}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header */}
        <header
          className="flex items-center justify-between px-4 py-3 sticky top-0 z-30 flex-shrink-0"
          style={{
            background: theme === "dark" ? "rgba(15,10,26,0.85)" : "rgba(245,244,248,0.85)",
            backdropFilter: "blur(12px)",
            borderBottom: theme === "dark" ? "1px solid rgba(255,255,255,0.06)" : "1px solid rgba(0,0,0,0.06)",
          }}
        >
          {/* Mobile: hamburger */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="md:hidden p-2 rounded-lg transition-colors active:scale-95"
            style={{ color: "#6b7280" }}
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Mobile: logo center */}
          <div className="md:hidden">
            <Logo className="h-7 w-auto" />
          </div>

          {/* Desktop: spacer */}
          <div className="hidden md:flex flex-1" />

          {/* Actions */}
          <div className="flex items-center gap-1">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg transition-all hover:bg-black/5 dark:hover:bg-white/10 active:scale-95"
              style={{ color: "#9ca3af" }}
              title={theme === "dark" ? "Modo claro" : "Modo escuro"}
            >
              {theme === "dark"
                ? <Sun className="w-[18px] h-[18px]" strokeWidth={1.5} />
                : <Moon className="w-[18px] h-[18px]" strokeWidth={1.5} />}
            </button>

            <div ref={notifRef} className="relative">
              <button
                onClick={toggleNotifPopup}
                className="relative p-2 rounded-lg transition-all hover:bg-black/5 dark:hover:bg-white/10 active:scale-95"
                style={{ color: "#9ca3af" }}
              >
                <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />
                {(unreadCount + mentionCount) > 0 && (
                  <span
                    className="absolute top-1 right-1 min-w-[16px] h-4 rounded-full text-[10px] font-bold flex items-center justify-center px-0.5"
                    style={{ background: "#e67efa", color: "#1a0d2c" }}
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  className="fixed sm:absolute inset-x-2 sm:inset-x-auto sm:right-0 top-14 sm:top-full sm:mt-2 rounded-xl border shadow-2xl overflow-hidden flex flex-col"
                  style={{
                    width: 440,
                    maxWidth: "calc(100vw - 16px)",
                    maxHeight: "80vh",
                    background: theme === "dark" ? "#1a1425" : "#ffffff",
                    borderColor: theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                    zIndex: 9999,
                  }}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between px-4 py-3.5 border-b flex-shrink-0" style={{ borderColor: theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" }}>
                    <h3 className="text-base font-semibold" style={{ color: theme === "dark" ? "#fff" : "#1a0d2c" }}>Notificações</h3>
                    <div className="flex items-center gap-3">
                      {unreadCount > 0 && (
                        <button onClick={markAllNotifRead} className="text-xs font-medium hover:opacity-70 transition-opacity" style={{ color: "#e67efa" }}>
                          Marcar como lidas
                        </button>
                      )}
                      <Link href="/dashboard/notifications" className="text-xs font-medium hover:opacity-70 transition-opacity"
                        style={{ color: theme === "dark" ? "rgba(255,255,255,0.5)" : "#64748b" }} onClick={() => setNotifOpen(false)}>
                        Ver todas
                      </Link>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="flex items-center gap-1 px-4 py-2.5 border-b flex-shrink-0" style={{ borderColor: theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" }}>
                    {([
                      { key: "unread" as const, icon: Bell, label: "Não lidas", count: unreadCount },
                      { key: "read" as const, icon: CheckCheck, label: "Lidas", count: 0 },
                      { key: "mentions" as const, icon: AtSign, label: "Menções", count: mentionCount },
                    ]).map(tab => (
                      <button key={tab.key} onClick={() => { setNotifTab(tab.key); setReplyOpenId(null); }}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
                        style={{
                          background: notifTab === tab.key ? (theme === "dark" ? "rgba(255,255,255,0.1)" : "#f1f5f9") : "transparent",
                          color: notifTab === tab.key ? (theme === "dark" ? "#fff" : "#1e293b") : (theme === "dark" ? "rgba(255,255,255,0.4)" : "#94a3b8"),
                        }}>
                        <tab.icon className="w-3.5 h-3.5" />
                        {tab.label}
                        {tab.count > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: "rgba(230,127,250,0.2)", color: "#e67efa" }}>{tab.count}</span>}
                      </button>
                    ))}
                  </div>

                  {/* Body */}
                  <div className="overflow-y-auto flex-1">
                    {notifLoading ? (
                      <div className="flex items-center justify-center py-12">
                        <LoopSpinner className="w-6 h-6" style={{ color: "#e67efa" }} />
                      </div>
                    ) : (() => {
                      const filtered = notifTab === "mentions"
                        ? notifications.filter(n => n.type === "MENTION")
                        : notifTab === "unread"
                        ? notifications.filter(n => !n.read)
                        : notifications.filter(n => n.read);

                      if (filtered.length === 0) {
                        return (
                          <div className="py-12 text-center">
                            {notifTab === "mentions"
                              ? <AtSign className="w-8 h-8 mx-auto mb-2" style={{ color: theme === "dark" ? "rgba(255,255,255,0.15)" : "#e2e8f0" }} />
                              : notifTab === "read"
                              ? <CheckCheck className="w-8 h-8 mx-auto mb-2" style={{ color: theme === "dark" ? "rgba(255,255,255,0.15)" : "#e2e8f0" }} />
                              : <Bell className="w-8 h-8 mx-auto mb-2" style={{ color: theme === "dark" ? "rgba(255,255,255,0.15)" : "#e2e8f0" }} />
                            }
                            <p className="text-sm" style={{ color: theme === "dark" ? "rgba(255,255,255,0.4)" : "#94a3b8" }}>
                              {notifTab === "mentions" ? "Nenhuma menção" : notifTab === "read" ? "Nenhuma notificação lida" : "Sem notificações novas"}
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div>
                          {filtered.map(n => {
                            const link = getNotifLink(n);
                            const isMention = n.type === "MENTION";
                            const canReply = isMention && (!!n.task || !!n.taskId || !!n.content);
                            const isReplyOpen = replyOpenId === n.id;

                            return (
                              <div key={n.id} className="border-b" style={{ borderColor: theme === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)" }}>
                                <div
                                  className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                                  style={{
                                    background: n.read ? "transparent" : (theme === "dark" ? "rgba(230,127,250,0.05)" : "rgba(230,127,250,0.04)"),
                                  }}
                                  onClick={() => { if (!n.read) markNotifRead(n.id); }}
                                >
                                  <div className="flex-shrink-0 mt-0.5">
                                    {NOTIF_ICON[n.type] || <Bell className="w-5 h-5 text-slate-400" />}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2">
                                      <p className="text-sm font-semibold" style={{ color: theme === "dark" ? "#fff" : "#1e293b" }}>
                                        {n.title}
                                      </p>
                                      {!n.read && <span className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5" style={{ background: "#e67efa" }} />}
                                    </div>
                                    <p className="text-sm mt-0.5 line-clamp-2" style={{ color: theme === "dark" ? "rgba(255,255,255,0.5)" : "#64748b" }}>
                                      {n.message}
                                    </p>

                                    {/* Context: task/content name */}
                                    {(n.task || n.content) && (
                                      <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                                        {n.task && (
                                          <span className="text-xs px-2 py-0.5 rounded font-medium truncate max-w-[240px]"
                                            style={{ background: theme === "dark" ? "rgba(255,255,255,0.08)" : "#f1f5f9", color: theme === "dark" ? "rgba(255,255,255,0.6)" : "#475569" }}>
                                            {n.task.title}
                                          </span>
                                        )}
                                        {!n.task && n.content && (
                                          <span className="text-xs px-2 py-0.5 rounded font-medium truncate max-w-[240px]"
                                            style={{ background: theme === "dark" ? "rgba(255,255,255,0.08)" : "#f1f5f9", color: theme === "dark" ? "rgba(255,255,255,0.6)" : "#475569" }}>
                                            {n.content.title}
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    <div className="flex items-center gap-3 mt-2">
                                      <span className="text-xs" style={{ color: theme === "dark" ? "rgba(255,255,255,0.3)" : "#94a3b8" }}>
                                        {format(new Date(n.createdAt), "dd MMM HH:mm", { locale: ptBR })}
                                      </span>
                                      {link && (
                                        <Link href={link} onClick={(e) => { e.stopPropagation(); if (!n.read) markNotifRead(n.id); setNotifOpen(false); }}
                                          className="inline-flex items-center gap-1 text-xs font-semibold hover:opacity-70 transition-opacity"
                                          style={{ color: "#e67efa" }}>
                                          <ExternalLink className="w-3 h-3" />
                                          {n.task ? "Ver tarefa" : n.content ? "Ver conteúdo" : "Ver conteúdos"}
                                        </Link>
                                      )}
                                      {canReply && (
                                        <button onClick={(e) => { e.stopPropagation(); setReplyOpenId(isReplyOpen ? null : n.id); }}
                                          className="inline-flex items-center gap-1 text-xs font-semibold hover:opacity-70 transition-opacity"
                                          style={{ color: isReplyOpen ? "#e67efa" : (theme === "dark" ? "rgba(255,255,255,0.4)" : "#64748b") }}>
                                          <MessageCircleIcon className="w-3 h-3" />
                                          {isReplyOpen ? "Fechar" : "Responder"}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Inline reply */}
                                {isReplyOpen && (
                                  <InlineReply notification={n} onSent={() => { if (!n.read) markNotifRead(n.id); }} />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="pb-20 sm:pb-0">
            {children}
          </div>
        </main>
      </div>

      <ToastContainerV2 />
      <SupportChat />

      {/* Mobile bottom navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
        style={{
          background: theme === "dark" ? "rgba(26,20,37,0.96)" : "rgba(255,255,255,0.96)",
          backdropFilter: "blur(16px)",
          borderTop: theme === "dark" ? "1px solid rgba(255,255,255,0.07)" : "1px solid rgba(0,0,0,0.07)",
        }}
      >
        <div className="flex items-center justify-around px-1 pt-2 pb-3">
          {getBottomNav(user.role).map(({ href, icon: Icon, label, badge }) => {
            const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
            const showBadge = badge && unreadCount > 0;
            return (
              <Link
                key={href}
                href={href}
                className="flex flex-col items-center gap-0.5 min-w-[56px] transition-all active:scale-90"
              >
                <div className="relative">
                  <Icon
                    className="w-[22px] h-[22px] transition-colors"
                    strokeWidth={isActive ? 2 : 1.5}
                    style={{ color: isActive ? "#e67efa" : "#9ca3af" }}
                  />
                  {showBadge && (
                    <span
                      className="absolute -top-1 -right-1.5 min-w-[14px] h-3.5 rounded-full text-[9px] font-bold flex items-center justify-center px-0.5"
                      style={{ background: "#e67efa", color: "#1a0d2c" }}
                    >
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </div>
                <span
                  className="text-[10px] font-medium transition-colors"
                  style={{ color: isActive ? "#e67efa" : "#9ca3af" }}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
