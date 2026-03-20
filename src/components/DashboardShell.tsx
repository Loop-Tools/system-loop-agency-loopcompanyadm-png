"use client";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Menu, Bell, MessageCircle, AtSign } from "lucide-react";
import Sidebar from "./Sidebar";
import Link from "next/link";
import Logo from "./Logo";
import ToastContainer from "./ToastContainer";

interface Props {
  user: { name?: string; email?: string; role: string; avatar?: string | null };
  unreadCount: number;
  children: React.ReactNode;
}


export default function DashboardShell({ user, unreadCount, children }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  // Auto-close sidebar on mobile when the route changes
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  return (
    <div className="flex h-screen bg-slate-50" style={{ height: "100dvh" }}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        user={user}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header — mobile hamburger + logo, desktop bell only */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-white sticky top-0 z-30 flex-shrink-0">
          {/* Mobile: hamburger | Desktop: empty spacer */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 active:bg-slate-200 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Mobile: logo center | Desktop: hidden */}
          <div className="md:hidden">
            <Logo className="h-8 w-auto" />
          </div>

          {/* Desktop: push bell to right */}
          <div className="hidden md:flex flex-1" />

          {/* @ mentions icon */}
          <Link href="/dashboard/notifications?filter=mentions"
            className="p-2 rounded-lg text-slate-400 hover:text-[#1a0d2c] hover:bg-slate-100 transition-colors"
            title="Minhas menções">
            <AtSign className="w-5 h-5" />
          </Link>

          {/* Bell icon */}
          <Link href="/dashboard/notifications" className="relative p-2 rounded-lg text-slate-400 hover:text-[#1a0d2c] hover:bg-slate-100 transition-colors">
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center"
                style={{ background: "#e67efa", color: "#1a0d2c" }}>
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="pb-20 sm:pb-0">
            {children}
          </div>
        </main>
      </div>

      <ToastContainer />

      {/* Support floating button */}
      <a
        href={`https://wa.me/${process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "351926214798"}?text=Ol%C3%A1%2C%20preciso%20de%20suporte%20no%20Loop!`}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-30 flex items-center gap-2 px-4 py-3 rounded-full shadow-lg font-semibold text-sm transition-opacity hover:opacity-90 active:opacity-75"
        style={{ background: "#25D366", color: "#ffffff" }}
        title="Falar com suporte"
      >
        <MessageCircle className="w-4 h-4" />
        <span className="hidden sm:inline">Suporte</span>
      </a>
    </div>
  );
}
