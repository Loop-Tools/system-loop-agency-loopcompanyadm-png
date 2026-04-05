"use client";
import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { Menu, Bell, AtSign, LayoutDashboard, FileText, Kanban, ListTodo, Users, Moon, Sun, Target, CheckCheck, XCircle, RefreshCw, Clock, ExternalLink, X } from "lucide-react";
import { useTheme } from "@/lib/theme";
import SidebarV2 from "./SidebarV2";
import Link from "next/link";
import Logo from "./Logo";
import ToastContainerV2 from "./ToastContainerV2";
import { MessageCircle } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import LoopSpinner from "./LoopSpinner";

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
  read: boolean; createdAt: string;
  content: { id: string; title: string } | null;
  task: { id: string; title: string; clientId: string; client?: { id: string; name: string } } | null;
  taskId?: string | null; clientId?: string | null;
}

const NOTIF_ICON: Record<string, React.ReactNode> = {
  REJECTION:     <XCircle className="w-4 h-4 text-red-500" />,
  REMINDER:      <Clock className="w-4 h-4 text-amber-500" />,
  REVISED:       <RefreshCw className="w-4 h-4 text-green-500" />,
  APPROVED:      <CheckCheck className="w-4 h-4 text-green-600" />,
  MENTION:       <AtSign className="w-4 h-4 text-[#e67efa]" />,
  TASK_APPROVAL: <CheckCheck className="w-4 h-4 text-blue-500" />,
};

export default function DashboardShellV2({ user, unreadCount: initialUnread, children }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(initialUnread);
  const [mentionCount, setMentionCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { theme, toggle: toggleTheme } = useTheme();

  // Poll unread count every 10 seconds + refresh when navigating to notifications
  useEffect(() => {
    function fetchUnread() {
      fetch("/api/notifications/unread-count").then(r => r.ok ? r.json() : null).then(d => {
        if (d && typeof d.count === "number") setUnreadCount(d.count);
        if (d && typeof d.mentionCount === "number") setMentionCount(d.mentionCount);
      }).catch(() => {});
    }
    fetchUnread();
    const i = setInterval(fetchUnread, 10000);
    return () => clearInterval(i);
  }, [pathname]);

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
        onToggleCollapse={() => setCollapsed((v) => !v)}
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

            <Link
              href="/dashboard/notifications?filter=mentions"
              className="relative p-2 rounded-lg transition-all hover:bg-black/5 active:scale-95"
              style={{ color: "#9ca3af" }}
              title="Minhas menções"
            >
              <AtSign className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {mentionCount > 0 && (
                <span
                  className="absolute top-1 right-1 min-w-[16px] h-4 rounded-full text-[10px] font-bold flex items-center justify-center px-0.5"
                  style={{ background: "#e67efa", color: "#1a0d2c" }}
                >
                  {mentionCount > 9 ? "9+" : mentionCount}
                </span>
              )}
            </Link>

            <div ref={notifRef} className="relative">
              <button
                onClick={toggleNotifPopup}
                className="relative p-2 rounded-lg transition-all hover:bg-black/5 dark:hover:bg-white/10 active:scale-95"
                style={{ color: "#9ca3af" }}
              >
                <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />
                {unreadCount > 0 && (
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
                  className="absolute right-0 top-full mt-2 rounded-xl border shadow-2xl overflow-hidden"
                  style={{
                    width: 380,
                    maxHeight: "70vh",
                    background: theme === "dark" ? "#1a1425" : "#ffffff",
                    borderColor: theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                    zIndex: 9999,
                  }}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" }}>
                    <h3 className="text-sm font-semibold" style={{ color: theme === "dark" ? "#fff" : "#1a0d2c" }}>Notificações</h3>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllNotifRead}
                          className="text-xs font-medium hover:opacity-70 transition-opacity"
                          style={{ color: "#e67efa" }}
                        >
                          Marcar todas como lidas
                        </button>
                      )}
                      <Link
                        href="/dashboard/notifications"
                        className="text-xs font-medium hover:opacity-70 transition-opacity"
                        style={{ color: theme === "dark" ? "rgba(255,255,255,0.5)" : "#64748b" }}
                        onClick={() => setNotifOpen(false)}
                      >
                        Ver todas
                      </Link>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="overflow-y-auto" style={{ maxHeight: "calc(70vh - 52px)" }}>
                    {notifLoading ? (
                      <div className="flex items-center justify-center py-12">
                        <LoopSpinner className="w-6 h-6" style={{ color: "#e67efa" }} />
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="py-12 text-center">
                        <Bell className="w-8 h-8 mx-auto mb-2" style={{ color: theme === "dark" ? "rgba(255,255,255,0.15)" : "#e2e8f0" }} />
                        <p className="text-sm" style={{ color: theme === "dark" ? "rgba(255,255,255,0.4)" : "#94a3b8" }}>
                          Sem notificações
                        </p>
                      </div>
                    ) : (
                      <div>
                        {notifications.map(n => {
                          const link = getNotifLink(n);
                          return (
                            <div
                              key={n.id}
                              className="flex items-start gap-3 px-4 py-3 border-b transition-colors cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                              style={{
                                borderColor: theme === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)",
                                background: n.read ? "transparent" : (theme === "dark" ? "rgba(230,127,250,0.05)" : "rgba(230,127,250,0.04)"),
                              }}
                              onClick={() => {
                                if (!n.read) markNotifRead(n.id);
                                if (link) { setNotifOpen(false); }
                              }}
                            >
                              <div className="flex-shrink-0 mt-0.5">
                                {NOTIF_ICON[n.type] || <Bell className="w-4 h-4 text-slate-400" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-semibold truncate" style={{ color: theme === "dark" ? "#fff" : "#1e293b" }}>
                                    {link ? (
                                      <Link href={link} onClick={() => setNotifOpen(false)} className="hover:underline">
                                        {n.title}
                                      </Link>
                                    ) : n.title}
                                  </p>
                                  {!n.read && <span className="w-2 h-2 rounded-full flex-shrink-0 mt-1" style={{ background: "#e67efa" }} />}
                                </div>
                                <p className="text-xs mt-0.5 line-clamp-2" style={{ color: theme === "dark" ? "rgba(255,255,255,0.5)" : "#64748b" }}>
                                  {n.message}
                                </p>
                                <div className="flex items-center gap-2 mt-1.5">
                                  <span className="text-[10px]" style={{ color: theme === "dark" ? "rgba(255,255,255,0.3)" : "#94a3b8" }}>
                                    {format(new Date(n.createdAt), "dd MMM HH:mm", { locale: ptBR })}
                                  </span>
                                  {link && (
                                    <Link
                                      href={link}
                                      onClick={(e) => { e.stopPropagation(); setNotifOpen(false); }}
                                      className="inline-flex items-center gap-0.5 text-[10px] font-semibold hover:opacity-70 transition-opacity"
                                      style={{ color: "#e67efa" }}
                                    >
                                      <ExternalLink className="w-2.5 h-2.5" />
                                      {n.task ? "Ver tarefa" : "Ver conteúdo"}
                                    </Link>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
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

      {/* Support button — hidden on mobile to leave room for bottom nav */}
      <a
        href={`https://wa.me/${process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "351926214798"}?text=Ol%C3%A1%2C%20preciso%20de%20suporte%20no%20Loop!`}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden sm:flex fixed bottom-6 right-6 z-30 items-center gap-2 px-4 py-3 rounded-full shadow-lg font-semibold text-sm transition-all hover:opacity-90 active:scale-95"
        style={{ background: "#25D366", color: "#ffffff" }}
        title="Falar com suporte"
      >
        <MessageCircle className="w-4 h-4" />
        <span>Suporte</span>
      </a>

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
