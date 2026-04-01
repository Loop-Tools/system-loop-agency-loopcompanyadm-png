"use client";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Menu, Bell, AtSign, LayoutDashboard, FileText, Kanban, ListTodo, Users, Moon, Sun, Target } from "lucide-react";
import { useTheme } from "@/lib/theme";
import SidebarV2 from "./SidebarV2";
import Link from "next/link";
import Logo from "./Logo";
import ToastContainerV2 from "./ToastContainerV2";
import { MessageCircle } from "lucide-react";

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

export default function DashboardShellV2({ user, unreadCount: initialUnread, children }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(initialUnread);
  const [mentionCount, setMentionCount] = useState(0);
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
  }, [pathname]);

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

            <Link
              href="/dashboard/notifications"
              className="relative p-2 rounded-lg transition-all hover:bg-black/5 active:scale-95"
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
            </Link>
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
