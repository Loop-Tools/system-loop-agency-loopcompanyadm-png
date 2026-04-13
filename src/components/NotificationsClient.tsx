"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Bell, CheckCheck, XCircle, RefreshCw, Clock, AtSign,
  MessageCircle, Send, Loader2, ExternalLink, X,
} from "lucide-react";
import LoopSpinner from "@/components/LoopSpinner";

interface Notification {
  id: string; type: string; title: string; message: string;
  read: boolean; createdAt: string; link?: string | null;
  content: { id: string; title: string; user?: { id: string; name: string } } | null;
  task: { id: string; title: string; clientId: string; client?: { id: string; name: string } } | null;
  taskId?: string | null;
  clientId?: string | null;
}
interface Props { notifications: Notification[]; filter?: "all" | "mentions"; }

interface MentionUser { id: string; name: string; email: string; avatar?: string | null; }

const TYPE_ICON: Record<string, React.ReactNode> = {
  REJECTION:     <XCircle className="w-5 h-5 text-red-500" />,
  REMINDER:      <Clock className="w-5 h-5 text-amber-500" />,
  REVISED:       <RefreshCw className="w-5 h-5 text-green-500" />,
  APPROVED:      <CheckCheck className="w-5 h-5 text-green-600" />,
  MENTION:       <AtSign className="w-5 h-5 text-[#e67efa]" />,
  TASK_APPROVAL: <CheckCheck className="w-5 h-5 text-blue-500" />,
};

export default function NotificationsClient({ notifications: initial, filter: initialFilter = "all" }: Props) {
  const [notifications, setNotifications] = useState(initial);
  const [marking, setMarking] = useState(false);
  const [tab, setTab] = useState<"unread" | "read" | "mentions">(initialFilter === "mentions" ? "mentions" : "unread");
  const [replyOpen, setReplyOpen] = useState<string | null>(null);
  const [mentionUsers, setMentionUsers] = useState<MentionUser[]>([]);

  // Load mentionable users for reply input
  useEffect(() => {
    fetch("/api/users/mentionable")
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setMentionUsers(data); })
      .catch(() => {});
  }, []);

  const allUnread = notifications.filter(n => !n.read);
  const allRead = notifications.filter(n => n.read);
  const mentions = notifications.filter(n => n.type === "MENTION");

  const displayed = tab === "unread" ? allUnread : tab === "read" ? allRead : mentions;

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

  function getTaskLink(n: Notification) {
    if (n.task) {
      return `/dashboard/operational?clientId=${n.task.clientId}&taskId=${n.task.id}`;
    }
    if (n.taskId) {
      if (n.clientId) return `/dashboard/operational?clientId=${n.clientId}&taskId=${n.taskId}`;
      return `/dashboard/operational`;
    }
    return null;
  }

  function getContentLink(n: Notification) {
    if (n.content) return `/dashboard/content/${n.content.id}`;
    if (n.link) return n.link;
    return null;
  }

  function NotifCard({ n }: { n: Notification }) {
    const taskLink = getTaskLink(n);
    const contentLink = getContentLink(n);
    const isMention = n.type === "MENTION";
    const isReplyOpen = replyOpen === n.id;
    const hasTask = !!n.task || !!n.taskId;
    const hasContent = (!!n.content || !!n.link) && !n.taskId;

    return (
      <div
        className={`rounded-xl border transition-colors ${n.read ? "bg-white border-slate-100" : "bg-[#fdf6ff] border-[#e67efa]/30"}`}
      >
        {/* Main notification content */}
        <div
          className="p-4 cursor-pointer"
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

              {/* Context label: task or content name + client */}
              {(n.task || n.content) && (
                <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                  {n.task && (
                    <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium truncate max-w-[180px] sm:max-w-[250px]">
                      📋 {n.task.title}
                    </span>
                  )}
                  {!n.task && n.content && (
                    <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium truncate max-w-[180px] sm:max-w-[250px]">
                      📄 {n.content.title}
                    </span>
                  )}
                  {(n.task?.client?.name || n.content?.user?.name) && (
                    <span className="text-xs bg-[#e67efa]/10 text-[#1a0d2c] px-2 py-0.5 rounded-md font-medium truncate max-w-[140px] sm:max-w-[200px]">
                      👤 {n.task?.client?.name || n.content?.user?.name}
                    </span>
                  )}
                </div>
              )}

              {/* Timestamp + action buttons */}
              <div className="flex items-center gap-2 mt-2.5 flex-wrap">
                <span className="text-xs text-slate-400">
                  {format(new Date(n.createdAt), "dd 'de' MMM 'às' HH:mm", { locale: ptBR })}
                </span>

                {/* Go to task button */}
                {taskLink && (
                  <Link
                    href={taskLink}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg transition-all hover:opacity-80"
                    style={{ background: "#1a0d2c", color: "#e67efa" }}
                    onClick={e => { e.stopPropagation(); if (!n.read) markRead(n.id); }}
                  >
                    <ExternalLink className="w-3 h-3" />
                    Ver tarefa
                  </Link>
                )}

                {/* Go to content button */}
                {hasContent && contentLink && (
                  <Link
                    href={contentLink}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg transition-all hover:opacity-80"
                    style={{ background: "#1a0d2c", color: "#e67efa" }}
                    onClick={e => { e.stopPropagation(); if (!n.read) markRead(n.id); }}
                  >
                    <ExternalLink className="w-3 h-3" />
                    {n.content ? "Ver conteúdo" : "Ver conteúdos"}
                  </Link>
                )}

                {/* Reply button for mentions */}
                {isMention && (hasTask || hasContent) && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setReplyOpen(isReplyOpen ? null : n.id); }}
                    className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg transition-all ${isReplyOpen ? "bg-[#e67efa]/20 text-[#1a0d2c]" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                  >
                    <MessageCircle className="w-3 h-3" />
                    Responder
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Inline reply section */}
        {isReplyOpen && (
          <ReplyBox
            notification={n}
            mentionUsers={mentionUsers}
            onClose={() => setReplyOpen(null)}
            onSent={() => { if (!n.read) markRead(n.id); }}
          />
        )}
      </div>
    );
  }

  const tabs = [
    { key: "unread" as const, label: "Não lidas", icon: <Bell className="w-3.5 h-3.5" />, count: allUnread.length },
    { key: "read" as const, label: "Lidas", icon: <CheckCheck className="w-3.5 h-3.5" />, count: 0 },
    { key: "mentions" as const, label: "Menções", icon: <AtSign className="w-3.5 h-3.5" />, count: mentions.length },
  ];

  const emptyMessages: Record<string, { title: string; subtitle: string }> = {
    unread: { title: "Tudo em dia! Sem notificações novas.", subtitle: "Você será notificado quando houver atualizações." },
    read: { title: "Nenhuma notificação lida.", subtitle: "As notificações lidas aparecerão aqui." },
    mentions: { title: "Nenhuma menção ainda.", subtitle: "Quando alguém te mencionar, aparecerá aqui." },
  };

  return (
    <div>
      {/* Tabs */}
      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 mb-5 w-full sm:w-fit overflow-x-auto">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${tab === t.key ? "bg-white shadow-sm text-[#1a0d2c]" : "text-slate-500 hover:text-slate-700"}`}>
            {t.icon}
            {t.label}
            {t.count > 0 && (
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none ${tab === t.key ? "bg-[#e67efa]/20 text-[#1a0d2c]" : "bg-slate-200 text-slate-500"}`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Mark all as read action (only on unread tab) */}
      {tab === "unread" && allUnread.length > 0 && (
        <div className="flex justify-end mb-3">
          <button onClick={markAllRead} disabled={marking}
            className="flex items-center gap-1.5 text-sm font-medium transition-opacity disabled:opacity-50 hover:opacity-75"
            style={{ color: "#e67efa" }}>
            <CheckCheck className="w-4 h-4" />
            {marking ? "..." : "Marcar todas como lidas"}
          </button>
        </div>
      )}

      {/* Notification list */}
      {displayed.length > 0 ? (
        <div className={`space-y-3 ${tab === "read" ? "opacity-75" : ""}`}>
          {displayed.map(n => <NotifCard key={n.id} n={n} />)}
        </div>
      ) : (
        <div className="text-center py-16 flex flex-col items-center gap-2">
          <Bell className="w-12 h-12 text-slate-200" />
          <p className="text-slate-500 font-medium">{emptyMessages[tab].title}</p>
          <p className="text-sm text-slate-400">{emptyMessages[tab].subtitle}</p>
        </div>
      )}
    </div>
  );
}

/* ─── Inline Reply Box ─── */

interface ReplyComment {
  id: string;
  text: string;
  createdAt: string;
  user: { id: string; name: string };
}

function ReplyBox({
  notification,
  mentionUsers,
  onClose,
  onSent,
}: {
  notification: Notification;
  mentionUsers: MentionUser[];
  onClose: () => void;
  onSent?: () => void;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [recentComments, setRecentComments] = useState<ReplyComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(true);

  // Mention state
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionDropdown, setMentionDropdown] = useState<MentionUser[]>([]);
  const [mentionIndex, setMentionIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isTask = !!notification.task || !!notification.taskId;
  const targetId = notification.task?.id || notification.taskId || notification.content?.id;

  // Load recent comments for context
  useEffect(() => {
    if (!targetId) return;
    const endpoint = isTask
      ? `/api/tasks/${targetId}/comment`
      : `/api/content/${targetId}/comment`;

    fetch(endpoint)
      .then(r => r.ok ? r.json() : [])
      .then(data => setRecentComments(Array.isArray(data) ? data.slice(-5) : []))
      .catch(() => {})
      .finally(() => setLoadingComments(false));
  }, [targetId, isTask]);

  function detectMention(val: string, cursor: number) {
    const before = val.slice(0, cursor);
    const match = before.match(/@([\w\u00C0-\u024F]*)$/);
    if (match) {
      const query = match[1].toLowerCase();
      setMentionQuery(query);
      const filtered = mentionUsers.filter(u =>
        u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query)
      ).slice(0, 5);
      setMentionDropdown(filtered);
      setMentionIndex(0);
    } else {
      setMentionQuery(null);
      setMentionDropdown([]);
    }
  }

  function insertMention(user: MentionUser) {
    if (!textareaRef.current) return;
    const cursor = textareaRef.current.selectionStart ?? text.length;
    const before = text.slice(0, cursor);
    const replaced = before.replace(/@([\w\u00C0-\u024F]*)$/, `@${user.name} `);
    const after = text.slice(cursor);
    setText(replaced + after);
    setMentionQuery(null);
    setMentionDropdown([]);
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const pos = replaced.length;
        textareaRef.current.setSelectionRange(pos, pos);
      }
    }, 0);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (mentionDropdown.length > 0) {
      if (e.key === "ArrowDown") { e.preventDefault(); setMentionIndex(i => Math.min(i + 1, mentionDropdown.length - 1)); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); setMentionIndex(i => Math.max(i - 1, 0)); return; }
      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); insertMention(mentionDropdown[mentionIndex]); return; }
      if (e.key === "Escape") { setMentionDropdown([]); setMentionQuery(null); return; }
    }
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  async function handleSend() {
    if (!text.trim() || !targetId) return;
    setSending(true);
    try {
      const endpoint = isTask
        ? `/api/tasks/${targetId}/comment`
        : `/api/content/${targetId}/comment`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim() }),
      });

      if (res.ok) {
        const comment = await res.json();
        setRecentComments(prev => [...prev, comment]);
        setText("");
        setSent(true);
        onSent?.();
        setTimeout(() => setSent(false), 3000);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="border-t border-slate-100 bg-slate-50/50 rounded-b-xl">
      {/* Recent comments (mini chat) */}
      <div className="px-4 pt-3 max-h-[200px] overflow-y-auto">
        {loadingComments ? (
          <div className="flex items-center gap-2 py-2">
            <LoopSpinner className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-400">Carregando comentários...</span>
          </div>
        ) : recentComments.length > 0 ? (
          <div className="space-y-2.5 mb-2">
            {recentComments.map(c => (
              <div key={c.id} className="flex items-start gap-2">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                  style={{ background: "#1a0d2c", color: "#e67efa" }}
                >
                  {c.user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xs font-semibold text-slate-700">{c.user.name}</span>
                    <span className="text-[10px] text-slate-400">
                      {format(new Date(c.createdAt), "dd/MM HH:mm", { locale: ptBR })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 break-words">{c.text}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-1 mb-2">Nenhum comentário anterior.</p>
        )}
      </div>

      {/* Reply input */}
      <div className="px-4 pb-3">
        <div className="flex gap-2 items-end relative">
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => { setText(e.target.value); detectMention(e.target.value, e.target.selectionStart ?? e.target.value.length); }}
              onKeyDown={handleKeyDown}
              placeholder="Escrever resposta..."
              rows={1}
              disabled={sending}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] resize-none bg-white"
            />

            {/* Mention dropdown */}
            {mentionDropdown.length > 0 && (
              <div className="absolute bottom-full left-0 mb-1 bg-white rounded-xl shadow-lg border border-slate-100 py-1 w-52 z-50">
                <div className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Mencionar</div>
                {mentionDropdown.map((user, idx) => (
                  <button key={user.id}
                    onClick={() => insertMention(user)}
                    className={`w-full flex items-center gap-2 px-3 py-1.5 text-sm text-left transition-colors ${idx === mentionIndex ? "bg-[#fdf6ff] text-[#1a0d2c]" : "text-slate-600 hover:bg-slate-50"}`}
                  >
                    {user.avatar ? (
                      <img src={user.avatar} alt={user.name} className="w-5 h-5 rounded-full object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0"
                        style={{ background: "#1a0d2c", color: "#e67efa" }}>
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="font-medium truncate">{user.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={handleSend}
            disabled={sending || !text.trim()}
            className="p-2 rounded-lg text-white disabled:opacity-40 transition-opacity flex-shrink-0"
            style={{ background: "#1a0d2c" }}
          >
            {sending ? <LoopSpinner className="w-4 h-4" /> : <Send className="w-4 h-4" />}
          </button>

          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sent confirmation */}
        {sent && (
          <p className="text-xs text-green-600 font-medium mt-1.5 flex items-center gap-1">
            <CheckCheck className="w-3.5 h-3.5" /> Resposta enviada!
          </p>
        )}

        {/* @ hint */}
        {mentionUsers.length > 0 && !sent && (
          <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
            <AtSign className="w-2.5 h-2.5" /> Digite @ para mencionar
          </p>
        )}
      </div>
    </div>
  );
}
