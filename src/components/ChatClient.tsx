"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { MessageCircle, Send, Hash, Users, User as UserIcon, Search, Volume2, VolumeX, Plus, X, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { linkifyText } from "@/lib/linkify";

interface ChatUser {
  id: string;
  name: string;
  role: string;
  avatar?: string | null;
}

interface ChannelMember {
  id: string;
  userId: string;
  muted: boolean;
  user: ChatUser;
}

interface MessageData {
  id: string;
  channelId: string;
  userId: string;
  content: string;
  mentions: string[];
  parentId: string | null;
  createdAt: string;
  user: ChatUser;
  _count: { replies: number };
}

interface ChannelData {
  id: string;
  name: string;
  type: string;
  clientId: string | null;
  members: ChannelMember[];
  messages: { id: string; content: string; user: { id: string; name: string } }[];
  unreadCount: number;
}

interface Props {
  currentUser: ChatUser;
}

export default function ChatClient({ currentUser }: Props) {
  const [channels, setChannels] = useState<ChannelData[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageData[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [showMentions, setShowMentions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");
  const [mentionIdx, setMentionIdx] = useState(0);
  const [threadParentId, setThreadParentId] = useState<string | null>(null);
  const [threadMessages, setThreadMessages] = useState<MessageData[]>([]);
  const [showNewChannel, setShowNewChannel] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeChannel = channels.find(c => c.id === activeChannelId);

  // Fetch channels
  const fetchChannels = useCallback(async () => {
    try {
      const res = await fetch("/api/chat/channels");
      if (res.ok) {
        const data = await res.json();
        setChannels(data);
        if (!activeChannelId && data.length > 0) setActiveChannelId(data[0].id);
      }
    } catch { } finally { setLoading(false); }
  }, [activeChannelId]);

  // Fetch messages for active channel
  const fetchMessages = useCallback(async () => {
    if (!activeChannelId) return;
    try {
      const res = await fetch(`/api/chat/channels/${activeChannelId}/messages`);
      if (res.ok) setMessages(await res.json());
    } catch { }
  }, [activeChannelId]);

  // Mark channel as read
  const markRead = useCallback(async (channelId: string) => {
    try {
      await fetch(`/api/chat/channels/${channelId}/read`, { method: "POST" });
      setChannels(prev => prev.map(c => c.id === channelId ? { ...c, unreadCount: 0 } : c));
    } catch { }
  }, []);

  // Initial load
  useEffect(() => { fetchChannels(); }, [fetchChannels]);

  // Fetch messages when active channel changes
  useEffect(() => {
    if (activeChannelId) {
      fetchMessages();
      markRead(activeChannelId);
    }
  }, [activeChannelId, fetchMessages, markRead]);

  // Polling for new messages (every 4 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMessages();
      fetchChannels();
    }, 4000);
    return () => clearInterval(interval);
  }, [fetchMessages, fetchChannels]);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Send message
  async function handleSend() {
    if (!input.trim() || !activeChannelId || sending) return;
    setSending(true);
    try {
      // Extract mentions
      const mentionRegex = /@(\w[\w\s]*?)(?=\s|$|@)/g;
      const mentionNames: string[] = [];
      let m: RegExpExecArray | null;
      while ((m = mentionRegex.exec(input)) !== null) mentionNames.push(m[1].trim());
      const mentionIds = activeChannel?.members
        .filter(mem => mentionNames.some(n => mem.user.name.toLowerCase().startsWith(n.toLowerCase())))
        .map(mem => mem.userId) || [];

      const res = await fetch(`/api/chat/channels/${activeChannelId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: input.trim(), mentions: mentionIds, parentId: threadParentId }),
      });
      if (res.ok) {
        setInput("");
        await fetchMessages();
        if (threadParentId) {
          const threadRes = await fetch(`/api/chat/channels/${activeChannelId}/messages?parentId=${threadParentId}`);
          if (threadRes.ok) setThreadMessages(await threadRes.json());
        }
      }
    } finally { setSending(false); }
  }

  // Handle input for @mentions
  function handleInputChange(value: string) {
    setInput(value);
    const lastAt = value.lastIndexOf("@");
    if (lastAt >= 0 && lastAt === value.length - 1) {
      setShowMentions(true);
      setMentionQuery("");
      setMentionIdx(0);
    } else if (lastAt >= 0) {
      const afterAt = value.slice(lastAt + 1);
      if (!afterAt.includes(" ") || afterAt.length < 20) {
        setShowMentions(true);
        setMentionQuery(afterAt);
        setMentionIdx(0);
      } else {
        setShowMentions(false);
      }
    } else {
      setShowMentions(false);
    }
  }

  function insertMention(user: ChatUser) {
    const lastAt = input.lastIndexOf("@");
    setInput(input.slice(0, lastAt) + `@${user.name} `);
    setShowMentions(false);
    inputRef.current?.focus();
  }

  // Create new channel
  async function handleCreateChannel() {
    if (!newChannelName.trim()) return;
    const res = await fetch("/api/chat/channels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newChannelName.trim(), type: "team", memberIds: [] }),
    });
    if (res.ok) {
      const ch = await res.json();
      setShowNewChannel(false);
      setNewChannelName("");
      await fetchChannels();
      setActiveChannelId(ch.id);
    }
  }

  // Open thread
  async function openThread(messageId: string) {
    setThreadParentId(messageId);
    try {
      const res = await fetch(`/api/chat/channels/${activeChannelId}/messages?parentId=${messageId}`);
      if (res.ok) setThreadMessages(await res.json());
    } catch { }
  }

  // Filter channels by search
  const filtered = channels.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));
  const clientChannels = filtered.filter(c => c.type === "client");
  const teamChannels = filtered.filter(c => c.type === "team");
  const directChannels = filtered.filter(c => c.type === "direct");

  const mentionMembers = activeChannel?.members.filter(m =>
    m.userId !== currentUser.id &&
    m.user.name.toLowerCase().includes(mentionQuery.toLowerCase())
  ) || [];

  // Render mention-highlighted text
  function renderMessage(content: string, mentions: string[]) {
    if (!mentions || mentions.length === 0) return linkifyText(content);
    const memberNames = activeChannel?.members.filter(m => mentions.includes(m.userId)).map(m => m.user.name) || [];
    let result = content;
    // We'll render as JSX with highlighted mentions
    const parts: React.ReactNode[] = [];
    let remaining = content;
    let key = 0;
    for (const name of memberNames) {
      const pattern = `@${name}`;
      const idx = remaining.indexOf(pattern);
      if (idx >= 0) {
        if (idx > 0) parts.push(<span key={key++}>{linkifyText(remaining.slice(0, idx))}</span>);
        parts.push(
          <span key={key++} className="font-semibold px-0.5 rounded" style={{ color: "#b870fc", background: "rgba(184,112,252,0.1)" }}>
            @{name}
          </span>
        );
        remaining = remaining.slice(idx + pattern.length);
      }
    }
    if (remaining) parts.push(<span key={key++}>{linkifyText(remaining)}</span>);
    return parts.length > 0 ? <>{parts}</> : linkifyText(content);
  }

  function getInitial(name: string) {
    return name.charAt(0).toUpperCase();
  }

  function getChannelIcon(type: string) {
    if (type === "client") return <UserIcon className="w-4 h-4" />;
    if (type === "team") return <Users className="w-4 h-4" />;
    return <Hash className="w-4 h-4" />;
  }

  if (loading) {
    return <div className="flex items-center justify-center h-full py-20 text-slate-400">A carregar chat...</div>;
  }

  return (
    <div className="flex h-[calc(100vh-64px)] bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Channel Sidebar */}
      <div className="w-72 border-r border-slate-100 flex flex-col bg-slate-50 flex-shrink-0">
        {/* Search */}
        <div className="p-3 border-b border-slate-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Pesquisar canais..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-4">
          {/* Client channels */}
          {clientChannels.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide px-2 mb-1">Clientes</p>
              {clientChannels.map(ch => (
                <button
                  key={ch.id}
                  onClick={() => setActiveChannelId(ch.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm transition-colors ${
                    ch.id === activeChannelId ? "bg-[#e67efa]/10 text-[#1a0d2c]" : "hover:bg-slate-100 text-slate-600"
                  }`}
                >
                  <div className="w-7 h-7 rounded-full bg-violet-500 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {getInitial(ch.name)}
                  </div>
                  <span className="truncate flex-1 font-medium">{ch.name}</span>
                  {ch.unreadCount > 0 && (
                    <span className="min-w-[20px] h-5 flex items-center justify-center rounded-full text-xs font-bold text-white bg-[#e67efa]">
                      {ch.unreadCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Team channels */}
          <div>
            <div className="flex items-center justify-between px-2 mb-1">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Equipa</p>
              {(currentUser.role === "ADMIN" || currentUser.role === "DIRECTOR") && (
                <button onClick={() => setShowNewChannel(true)} className="p-0.5 rounded hover:bg-slate-200">
                  <Plus className="w-3.5 h-3.5 text-slate-400" />
                </button>
              )}
            </div>
            {teamChannels.map(ch => (
              <button
                key={ch.id}
                onClick={() => setActiveChannelId(ch.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm transition-colors ${
                  ch.id === activeChannelId ? "bg-[#e67efa]/10 text-[#1a0d2c]" : "hover:bg-slate-100 text-slate-600"
                }`}
              >
                <Hash className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span className="truncate flex-1 font-medium">{ch.name}</span>
                {ch.unreadCount > 0 && (
                  <span className="min-w-[20px] h-5 flex items-center justify-center rounded-full text-xs font-bold text-white bg-[#e67efa]">
                    {ch.unreadCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* DMs */}
          {directChannels.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide px-2 mb-1">Mensagens Diretas</p>
              {directChannels.map(ch => {
                const other = ch.members.find(m => m.userId !== currentUser.id);
                return (
                  <button
                    key={ch.id}
                    onClick={() => setActiveChannelId(ch.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm transition-colors ${
                      ch.id === activeChannelId ? "bg-[#e67efa]/10 text-[#1a0d2c]" : "hover:bg-slate-100 text-slate-600"
                    }`}
                  >
                    <div className="w-7 h-7 rounded-full bg-slate-300 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                      {getInitial(other?.user.name || ch.name)}
                    </div>
                    <span className="truncate flex-1 font-medium">{other?.user.name || ch.name}</span>
                    {ch.unreadCount > 0 && (
                      <span className="min-w-[20px] h-5 flex items-center justify-center rounded-full text-xs font-bold text-white bg-[#e67efa]">
                        {ch.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* New channel form */}
        {showNewChannel && (
          <div className="p-3 border-t border-slate-100 bg-white">
            <input
              value={newChannelName}
              onChange={e => setNewChannelName(e.target.value)}
              placeholder="Nome do canal..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg mb-2 focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
              onKeyDown={e => e.key === "Enter" && handleCreateChannel()}
              autoFocus
            />
            <div className="flex gap-2">
              <button onClick={handleCreateChannel} className="flex-1 py-1.5 text-xs font-semibold rounded-lg text-white" style={{ background: "#e67efa" }}>
                Criar
              </button>
              <button onClick={() => { setShowNewChannel(false); setNewChannelName(""); }} className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 text-slate-500">
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {activeChannel ? (
          <>
            {/* Header */}
            <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-100">
              {getChannelIcon(activeChannel.type)}
              <h2 className="font-semibold text-[#1a0d2c]">{activeChannel.name}</h2>
              <span className="text-xs text-slate-400">{activeChannel.members.length} membros</span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center text-slate-400 text-sm py-10">
                  <MessageCircle className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  Nenhuma mensagem ainda. Inicia a conversa!
                </div>
              )}
              {messages.map((msg, i) => {
                const isOwn = msg.userId === currentUser.id;
                const showAvatar = i === 0 || messages[i - 1].userId !== msg.userId ||
                  new Date(msg.createdAt).getTime() - new Date(messages[i - 1].createdAt).getTime() > 300000;
                return (
                  <div key={msg.id} className={`group flex gap-3 ${!showAvatar ? "ml-10" : ""}`}>
                    {showAvatar && (
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                        style={{ background: isOwn ? "#e67efa" : "#6366f1" }}>
                        {msg.user.avatar ? (
                          <img src={msg.user.avatar} className="w-8 h-8 rounded-full object-cover" alt="" />
                        ) : getInitial(msg.user.name)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      {showAvatar && (
                        <div className="flex items-baseline gap-2 mb-0.5">
                          <span className="font-semibold text-sm text-[#1a0d2c]">{msg.user.name}</span>
                          <span className="text-xs text-slate-400">
                            {format(new Date(msg.createdAt), "HH:mm", { locale: ptBR })}
                          </span>
                        </div>
                      )}
                      <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">
                        {renderMessage(msg.content, msg.mentions)}
                      </p>
                      {/* Thread / Reply */}
                      <div className="flex items-center gap-2 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {msg._count.replies > 0 && (
                          <button onClick={() => openThread(msg.id)}
                            className="flex items-center gap-1 text-xs font-medium hover:underline" style={{ color: "#b870fc" }}>
                            <ChevronRight className="w-3 h-3" />
                            {msg._count.replies} {msg._count.replies === 1 ? "resposta" : "respostas"}
                          </button>
                        )}
                        <button onClick={() => openThread(msg.id)}
                          className="text-xs text-slate-400 hover:text-slate-600">
                          Responder
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-slate-100 relative">
              {/* Mention dropdown */}
              {showMentions && mentionMembers.length > 0 && (
                <div className="absolute bottom-full left-4 mb-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-40 overflow-y-auto w-60 z-20">
                  {mentionMembers.map((m, idx) => (
                    <button
                      key={m.userId}
                      onClick={() => insertMention(m.user)}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-slate-50 ${idx === mentionIdx ? "bg-slate-50" : ""}`}
                    >
                      <div className="w-6 h-6 rounded-full bg-[#6366f1] text-white flex items-center justify-center text-xs font-bold">
                        {getInitial(m.user.name)}
                      </div>
                      <span className="font-medium">{m.user.name}</span>
                      <span className="text-xs text-slate-400 ml-auto">{m.user.role}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => handleInputChange(e.target.value)}
                  onKeyDown={e => {
                    if (showMentions && mentionMembers.length > 0) {
                      if (e.key === "ArrowDown") { e.preventDefault(); setMentionIdx(i => Math.min(i + 1, mentionMembers.length - 1)); }
                      if (e.key === "ArrowUp") { e.preventDefault(); setMentionIdx(i => Math.max(i - 1, 0)); }
                      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); insertMention(mentionMembers[mentionIdx].user); }
                      if (e.key === "Escape") setShowMentions(false);
                    } else if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
                  }}
                  placeholder={threadParentId ? "Responder na thread..." : "Escrever mensagem... (@nome para mencionar)"}
                  rows={1}
                  className="flex-1 resize-none border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] max-h-32"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || sending}
                  className="p-2.5 rounded-xl text-white disabled:opacity-40 transition-opacity flex-shrink-0"
                  style={{ background: "#e67efa" }}
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              {threadParentId && (
                <div className="flex items-center gap-2 mt-2 text-xs text-slate-500">
                  <span>Respondendo na thread</span>
                  <button onClick={() => { setThreadParentId(null); setThreadMessages([]); }}
                    className="text-[#e67efa] hover:underline">Cancelar</button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-400">
            <div className="text-center">
              <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Seleciona um canal para começar</p>
            </div>
          </div>
        )}
      </div>

      {/* Thread panel */}
      {threadParentId && activeChannel && (
        <div className="w-80 border-l border-slate-100 flex flex-col bg-white flex-shrink-0">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <h3 className="font-semibold text-sm text-[#1a0d2c]">Thread</h3>
            <button onClick={() => { setThreadParentId(null); setThreadMessages([]); }} className="p-1 rounded hover:bg-slate-100">
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          {/* Parent message */}
          {(() => {
            const parent = messages.find(m => m.id === threadParentId);
            if (!parent) return null;
            return (
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="font-semibold text-xs text-[#1a0d2c]">{parent.user.name}</span>
                  <span className="text-xs text-slate-400">{format(new Date(parent.createdAt), "HH:mm")}</span>
                </div>
                <p className="text-sm text-slate-600 whitespace-pre-wrap">{renderMessage(parent.content, parent.mentions)}</p>
              </div>
            );
          })()}

          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {threadMessages.map(msg => (
              <div key={msg.id} className="flex gap-2">
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                  style={{ background: msg.userId === currentUser.id ? "#e67efa" : "#6366f1" }}>
                  {getInitial(msg.user.name)}
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5 mb-0.5">
                    <span className="font-semibold text-xs">{msg.user.name}</span>
                    <span className="text-xs text-slate-400">{format(new Date(msg.createdAt), "HH:mm")}</span>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{renderMessage(msg.content, msg.mentions)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
