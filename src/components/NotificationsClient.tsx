"use client";
import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Bell, CheckCheck, XCircle, RefreshCw, Clock, AtSign, ChevronDown } from "lucide-react";

interface Notification {
  id: string; type: string; title: string; message: string;
  read: boolean; createdAt: string;
  content: { id: string; title: string } | null;
  taskId?: string | null;
  clientId?: string | null;
  link?: string | null;
}
interface Props { notifications: Notification[]; filter?: "all" | "mentions"; }

const TYPE_ICON: Record<string, React.ReactNode> = {
  REJECTION:     <XCircle className="w-5 h-5 text-red-500" />,
  REMINDER:      <Clock className="w-5 h-5 text-amber-500" />,
  REVISED:       <RefreshCw className="w-5 h-5 text-green-500" />,
  APPROVED:      <CheckCheck className="w-5 h-5 text-green-600" />,
  MENTION:       <AtSign className="w-5 h-5 text-[#e67efa]" />,
  TASK_APPROVAL: <CheckCheck className="w-5 h-5 text-blue-500" />,
  CHAT_MENTION:  <AtSign className="w-5 h-5 text-[#b870fc]" />,
};

export default function NotificationsClient({ notifications: initial, filter: initialFilter = "all" }: Props) {
  const [notifications, setNotifications] = useState(initial);
  const [marking, setMarking] = useState(false);
  const [filter, setFilter] = useState<"all" | "mentions">(initialFilter);
  const [showRead, setShowRead] = useState(false);

  const filtered = filter === "mentions"
    ? notifications.filter(n => n.type === "MENTION")
    : notifications;

  const unread = filtered.filter(n => !n.read);
  const read = filtered.filter(n => n.read);

  async function markRead(id: string) {
    await fetch(`/api/notifications/${id}/read`, { method: "POST" });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }

  async function markAllRead() {
    setMarking(true);
    await fetch("/api/notifications/read-all", { method: "POST" });
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setMarking(false);
  }

  function getLink(n: Notification) {
    if (n.link) return n.link;
    if (n.taskId) {
      if (n.clientId) return `/dashboard/operational?clientId=${n.clientId}`;
      return `/dashboard/operational`;
    }
    if (n.content) return `/dashboard/content/${n.content.id}`;
    return null;
  }

  function NotifCard({ n }: { n: Notification }) {
    const link = getLink(n);
    return (
      <div
        className={`rounded-xl border p-4 transition-colors cursor-pointer ${n.read ? "bg-white border-slate-100" : "bg-[#fdf6ff] border-[#e67efa]/30"}`}
        onClick={() => !n.read && markRead(n.id)}
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex-shrink-0">
            {TYPE_ICON[n.type] || <Bell className="w-5 h-5 text-slate-400" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <p className={`text-sm font-semibold ${n.read ? "text-slate-600" : "text-slate-800"}`}>{n.title}</p>
              {!n.read && <span className="w-2 h-2 rounded-full bg-[#e67efa] flex-shrink-0 mt-1.5" />}
            </div>
            <p className="text-sm text-slate-500 mt-0.5">{n.message}</p>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-xs text-slate-400">
                {format(new Date(n.createdAt), "dd 'de' MMM 'às' HH:mm", { locale: ptBR })}
              </span>
              {link && (
                <Link href={link}
                  className="text-xs font-medium hover:opacity-75 transition-opacity"
                  style={{ color: "#e67efa" }}
                  onClick={e => e.stopPropagation()}>
                  Ver →
                </Link>
              )}
              {n.content && !n.taskId && (
                <Link href={`/dashboard/content/${n.content.id}`}
                  className="text-xs font-medium hover:opacity-75 transition-opacity"
                  style={{ color: "#e67efa" }}
                  onClick={e => e.stopPropagation()}>
                  Ver conteúdo →
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Filter tabs */}
      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 mb-5 w-fit">
        {(["all", "mentions"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${filter === f ? "bg-white shadow-sm text-[#1a0d2c]" : "text-slate-500 hover:text-slate-700"}`}>
            {f === "mentions" ? <AtSign className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
            {f === "all" ? "Todas" : "Menções"}
          </button>
        ))}
      </div>

      {/* Unread section */}
      {unread.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-700">Não lidas</span>
              <span className="text-xs bg-[#e67efa]/20 text-[#1a0d2c] font-bold px-2 py-0.5 rounded-full">{unread.length}</span>
            </div>
            <button onClick={markAllRead} disabled={marking}
              className="flex items-center gap-1.5 text-sm font-medium transition-opacity disabled:opacity-50 hover:opacity-75"
              style={{ color: "#e67efa" }}>
              <CheckCheck className="w-4 h-4" />
              {marking ? "..." : "Marcar todas como lidas"}
            </button>
          </div>
          <div className="space-y-3">
            {unread.map(n => <NotifCard key={n.id} n={n} />)}
          </div>
        </div>
      )}

      {/* Read section */}
      {read.length > 0 && (
        <div>
          <button
            onClick={() => setShowRead(v => !v)}
            className="flex items-center gap-2 mb-3 text-sm font-semibold text-slate-500 hover:text-slate-700 transition-colors">
            <ChevronDown className={`w-4 h-4 transition-transform ${showRead ? "rotate-180" : ""}`} />
            Lidas ({read.length})
          </button>
          {showRead && (
            <div className="space-y-3 opacity-75">
              {read.map(n => <NotifCard key={n.id} n={n} />)}
            </div>
          )}
        </div>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-16 flex flex-col items-center gap-2">
          <Bell className="w-12 h-12 text-slate-200" />
          <p className="text-slate-500 font-medium">
            {filter === "mentions" ? "Nenhuma menção ainda." : "Tudo em dia! Sem notificações novas."}
          </p>
          <p className="text-sm text-slate-400">
            {filter === "mentions" ? "Quando alguém te mencionar, aparecerá aqui." : "Você será notificado quando houver atualizações."}
          </p>
        </div>
      )}
    </div>
  );
}
