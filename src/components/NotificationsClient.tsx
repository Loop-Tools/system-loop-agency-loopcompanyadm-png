"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Bell, CheckCheck, XCircle, RefreshCw, Clock } from "lucide-react";

interface Notification {
  id: string; type: string; title: string; message: string;
  read: boolean; createdAt: string;
  content: { id: string; title: string } | null;
}
interface Props { notifications: Notification[]; }

const TYPE_ICON: Record<string, React.ReactNode> = {
  REJECTION: <XCircle className="w-5 h-5 text-red-500" />,
  REMINDER:  <Clock className="w-5 h-5 text-amber-500" />,
  REVISED:   <RefreshCw className="w-5 h-5 text-green-500" />,
  APPROVED:  <CheckCheck className="w-5 h-5 text-green-600" />,
};

export default function NotificationsClient({ notifications: initial }: Props) {
  const [notifications, setNotifications] = useState(initial);
  const [marking, setMarking] = useState(false);

  const unread = notifications.filter((n) => !n.read).length;

  // Auto-mark all as read when page opens
  useEffect(() => {
    if (initial.some((n) => !n.read)) {
      fetch("/api/notifications", { method: "PATCH" });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    }
  }, []);

  async function markAllRead() {
    setMarking(true);
    await fetch("/api/notifications", { method: "PATCH" });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setMarking(false);
  }

  return (
    <div>
      {unread > 0 && (
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-slate-500">{unread} não lida{unread !== 1 ? "s" : ""}</span>
          <button onClick={markAllRead} disabled={marking}
            className="flex items-center gap-1.5 text-sm font-medium transition-opacity disabled:opacity-50"
            style={{ color: "#e67efa" }}>
            <CheckCheck className="w-4 h-4" />
            {marking ? "Marcando..." : "Marcar todas como lidas"}
          </button>
        </div>
      )}

      <div className="space-y-3">
        {notifications.map((n) => (
          <div key={n.id}
            className="rounded-xl border p-4 bg-white border-slate-100">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex-shrink-0">{TYPE_ICON[n.type] || <Bell className="w-5 h-5 text-slate-400" />}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-700">{n.title}</p>
                <p className="text-sm text-slate-500 mt-0.5">{n.message}</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-xs text-slate-400">
                    {format(new Date(n.createdAt), "dd 'de' MMM 'às' HH:mm", { locale: ptBR })}
                  </span>
                  {n.content && (
                    <Link href={`/dashboard/content/${n.content.id}`}
                      className="text-xs font-medium hover:opacity-75 transition-opacity"
                      style={{ color: "#e67efa" }}>
                      Ver conteúdo →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

        {notifications.length === 0 && (
          <div className="text-center py-16">
            <Bell className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500">Nenhuma notificação ainda</p>
          </div>
        )}
      </div>
    </div>
  );
}
