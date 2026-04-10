"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  X,
  Send,
  Sparkles,
  Loader2,
  Check,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  List,
  FolderOpen,
  Plus,
  Pencil,
  Trash2,
  HardDrive,
  Folder,
  Link2,
} from "lucide-react";
import { COLOR } from "../constants";
import LoopSpinner from "@/components/LoopSpinner";
import DrivePickerModal from "@/components/drive/DrivePickerModal";
import ConnectDrivePrompt from "@/components/drive/ConnectDrivePrompt";

// ─── Types ───────────────────────────────────────────────────────────────────

interface ToolCard {
  id: string;
  name: string;
  input: Record<string, unknown>;
  result?: string;
  status: "pending" | "done" | "error";
  expanded: boolean;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  toolCards: ToolCard[];
  isStreaming: boolean;
}

type StreamEvent =
  | { type: "text"; text: string }
  | { type: "tool_use"; id: string; name: string; input: Record<string, unknown> }
  | { type: "tool_result"; id: string; result: string }
  | { type: "tool_error"; id: string; error: string }
  | { type: "done" }
  | { type: "error"; message: string };

interface AgentPanelProps {
  clientId: string;
  onClose: () => void;
  onTasksChanged: () => void;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const TOOL_META: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  list_groups: { label: "Listar grupos", icon: FolderOpen },
  list_tasks: { label: "Listar tarefas", icon: List },
  create_task: { label: "Criar tarefa", icon: Plus },
  update_task: { label: "Atualizar tarefa", icon: Pencil },
  delete_task: { label: "Eliminar tarefa", icon: Trash2 },
  drive_list_folder: { label: "Listar pasta no Drive", icon: HardDrive },
  drive_create_folder: { label: "Criar pasta no Drive", icon: Folder },
  drive_get_folder_url: { label: "Obter URL da pasta", icon: Link2 },
};

const SUGGESTIONS = [
  "Quais grupos existem?",
  "Cria 5 tarefas de Reels no grupo Edição de Vídeo",
  "Cria 5 pastas (Roteiro 01–05) na pasta de trabalho e cria 5 tarefas no grupo Edição de Vídeos com os mesmos nomes, associando cada link",
  "Lista todas as tarefas pendentes",
];

const DRIVE_MUTATING_TOOLS = new Set(["create_task", "update_task", "delete_task", "drive_create_folder"]);

function getToolInputSummary(name: string, input: Record<string, unknown>): string {
  switch (name) {
    case "create_task":
      return `"${input.title}"`;
    case "update_task":
      return input.title
        ? `"${input.title}"`
        : input.contentUrl
        ? "associar link"
        : String(input.taskId ?? "").slice(0, 8) + "…";
    case "delete_task":
      return String(input.taskId ?? "").slice(0, 8) + "…";
    case "list_tasks":
      return input.groupId ? "por grupo" : "todos";
    case "drive_create_folder":
      return `"${input.name}"`;
    case "drive_list_folder":
      return input.folderId ? String(input.folderId).slice(0, 8) + "…" : "pasta atual";
    case "drive_get_folder_url":
      return String(input.folderId ?? "").slice(0, 8) + "…";
    default:
      return "";
  }
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function ToolCardView({
  card,
  onToggle,
}: {
  card: ToolCard;
  onToggle: (id: string) => void;
}) {
  const meta = TOOL_META[card.name] ?? { label: card.name, icon: Sparkles };
  const Icon = meta.icon;
  const summary = getToolInputSummary(card.name, card.input);

  return (
    <div
      className="rounded-lg border text-xs overflow-hidden"
      style={{
        borderColor:
          card.status === "error"
            ? "#FCA5A5"
            : card.status === "done"
            ? "#BBF7D0"
            : "#E5E7EB",
        background:
          card.status === "error"
            ? "#FEF2F2"
            : card.status === "done"
            ? "#F0FDF4"
            : "#F9FAFB",
      }}
    >
      <div
        className="flex items-center gap-2 px-3 py-1.5 cursor-pointer select-none"
        onClick={() => card.result && onToggle(card.id)}
      >
        {/* Status indicator */}
        <div className="flex-shrink-0">
          {card.status === "pending" ? (
            <LoopSpinner className="w-3.5 h-3.5 text-slate-400" />
          ) : card.status === "done" ? (
            <Check className="w-3.5 h-3.5 text-green-600" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 text-red-500" />
          )}
        </div>

        {/* Icon + label */}
        <Icon className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
        <span className="font-medium text-slate-700">{meta.label}</span>
        {summary && <span className="text-slate-500 truncate flex-1">{summary}</span>}

        {/* Expand toggle */}
        {card.result && (
          <div className="flex-shrink-0 ml-auto">
            {card.expanded ? (
              <ChevronUp className="w-3 h-3 text-slate-400" />
            ) : (
              <ChevronDown className="w-3 h-3 text-slate-400" />
            )}
          </div>
        )}
      </div>

      {/* Expanded result */}
      {card.expanded && card.result && (
        <div
          className="px-3 pb-2 whitespace-pre-wrap border-t"
          style={{
            borderColor: card.status === "error" ? "#FCA5A5" : "#D1FAE5",
            color: card.status === "error" ? "#B91C1C" : "#166534",
            fontSize: 11,
            lineHeight: 1.6,
          }}
        >
          {card.result}
        </div>
      )}
    </div>
  );
}

function MessageBubble({
  message,
  onToggleTool,
}: {
  message: ChatMessage;
  onToggleTool: (msgId: string, toolId: string) => void;
}) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-3`}>
      {!isUser && (
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mr-2 mt-0.5"
          style={{ background: "#e67efa" }}
        >
          <Sparkles className="w-3.5 h-3.5 text-white" />
        </div>
      )}

      <div className={`max-w-[80%] ${isUser ? "items-end" : "items-start"} flex flex-col gap-1.5`}>
        {/* Text */}
        {message.text && (
          <div
            className="rounded-2xl px-3 py-2 text-sm leading-relaxed"
            style={
              isUser
                ? { background: "#1a0d2c", color: "#FFFFFF", borderBottomRightRadius: 4 }
                : {
                    background: "#FFFFFF",
                    color: COLOR.primaryText,
                    border: `1px solid ${COLOR.border}`,
                    borderBottomLeftRadius: 4,
                  }
            }
          >
            {message.text}
            {message.isStreaming && (
              <span className="inline-block w-1 h-3.5 bg-purple-400 animate-pulse ml-0.5 rounded-sm align-middle" />
            )}
          </div>
        )}

        {/* Tool cards */}
        {message.toolCards.length > 0 && (
          <div className="w-full flex flex-col gap-1">
            {message.toolCards.map((card) => (
              <ToolCardView
                key={card.id}
                card={card}
                onToggle={(id) => onToggleTool(message.id, id)}
              />
            ))}
          </div>
        )}

        {/* Streaming indicator when there's no text yet */}
        {message.isStreaming && !message.text && message.toolCards.length === 0 && (
          <div className="flex items-center gap-1.5 px-3 py-2">
            <LoopSpinner className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-xs text-slate-400">A pensar…</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function AgentPanel({ clientId, onClose, onTasksChanged }: AgentPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const didChangeRef = useRef(false);

  // Drive working folder state
  const [workingFolder, setWorkingFolder] = useState<{ id: string; name: string } | null>(null);
  const [drivePickerOpen, setDrivePickerOpen] = useState(false);
  const [driveConnected, setDriveConnected] = useState<boolean | null>(null);
  const [driveCanManage, setDriveCanManage] = useState(false);
  const [showConnectPrompt, setShowConnectPrompt] = useState(false);

  // Check Drive connection status once on mount
  useEffect(() => {
    let cancelled = false;
    fetch("/api/drive/status")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (cancelled) return;
        setDriveConnected(!!data.connected);
        setDriveCanManage(!!data.canManage);
      })
      .catch(() => {
        if (!cancelled) setDriveConnected(false);
      });
    return () => { cancelled = true; };
  }, []);

  function handleOpenDrivePicker() {
    if (driveConnected === null) return;
    if (!driveConnected) {
      setShowConnectPrompt(true);
      return;
    }
    setDrivePickerOpen(true);
  }

  // Scroll to bottom on new content
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-focus input
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const toggleTool = useCallback((msgId: string, toolId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id !== msgId
          ? m
          : {
              ...m,
              toolCards: m.toolCards.map((c) =>
                c.id !== toolId ? c : { ...c, expanded: !c.expanded }
              ),
            }
      )
    );
  }, []);

  async function sendMessage(text: string) {
    if (!text.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text: text.trim(),
      toolCards: [],
      isStreaming: false,
    };

    const assistantMsgId = crypto.randomUUID();
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: "assistant",
      text: "",
      toolCards: [],
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput("");
    setIsLoading(true);
    didChangeRef.current = false;

    // Build conversation history for API
    const history = [...messages, userMsg].map((m) => ({
      role: m.role,
      text: m.text || "(tool actions)",
    }));

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history,
          clientId,
          workingFolderId: workingFolder?.id ?? null,
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          let event: StreamEvent;
          try {
            event = JSON.parse(line.slice(6));
          } catch {
            continue;
          }

          handleStreamEvent(event, assistantMsgId);
        }
      }
    } catch (e) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id !== assistantMsgId
            ? m
            : {
                ...m,
                text: `Erro: ${e instanceof Error ? e.message : "Erro desconhecido"}`,
                isStreaming: false,
              }
        )
      );
    } finally {
      setIsLoading(false);
      // Finalize streaming state
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantMsgId ? { ...m, isStreaming: false } : m))
      );
      // Refresh tasks if any were created/modified/deleted
      if (didChangeRef.current) onTasksChanged();
    }
  }

  function handleStreamEvent(event: StreamEvent, assistantMsgId: string) {
    switch (event.type) {
      case "text":
        setMessages((prev) =>
          prev.map((m) =>
            m.id !== assistantMsgId ? m : { ...m, text: m.text + event.text }
          )
        );
        break;

      case "tool_use":
        setMessages((prev) =>
          prev.map((m) =>
            m.id !== assistantMsgId
              ? m
              : {
                  ...m,
                  toolCards: [
                    ...m.toolCards,
                    {
                      id: event.id,
                      name: event.name,
                      input: event.input,
                      status: "pending" as const,
                      expanded: false,
                    },
                  ],
                }
          )
        );
        break;

      case "tool_result":
        setMessages((prev) =>
          prev.map((m) =>
            m.id !== assistantMsgId
              ? m
              : {
                  ...m,
                  toolCards: m.toolCards.map((c) => {
                    if (c.id !== event.id) return c;
                    if (DRIVE_MUTATING_TOOLS.has(c.name)) {
                      didChangeRef.current = true;
                    }
                    return { ...c, result: event.result, status: "done" as const };
                  }),
                }
          )
        );
        break;

      case "tool_error":
        setMessages((prev) =>
          prev.map((m) =>
            m.id !== assistantMsgId
              ? m
              : {
                  ...m,
                  toolCards: m.toolCards.map((c) =>
                    c.id !== event.id ? c : { ...c, result: event.error, status: "error" as const }
                  ),
                }
          )
        );
        break;

      case "done":
        setMessages((prev) =>
          prev.map((m) =>
            m.id !== assistantMsgId ? m : { ...m, isStreaming: false }
          )
        );
        break;

      case "error":
        setMessages((prev) =>
          prev.map((m) =>
            m.id !== assistantMsgId
              ? m
              : { ...m, text: `Erro: ${event.message}`, isStreaming: false }
          )
        );
        break;
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className="fixed right-0 top-0 bottom-0 z-50 flex flex-col shadow-2xl"
        style={{
          width: "clamp(340px, 30vw, 440px)",
          background: "#F8F9FC",
          borderLeft: `1px solid ${COLOR.border}`,
        }}
      >
        {/* Header */}
        <div
          className="flex flex-col gap-2 px-4 py-3 border-b flex-shrink-0"
          style={{ background: "#1a0d2c", borderColor: "#2d1a4a" }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: "#e67efa20" }}
            >
              <Sparkles className="w-4 h-4" style={{ color: "#e67efa" }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">Loop IA</p>
              <p className="text-xs text-white/40">Loop · Claude Haiku</p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4 text-white/60" />
            </button>
          </div>

          {/* Working folder selector */}
          <div className="flex items-center gap-2">
            {workingFolder ? (
              <div
                className="flex items-center gap-2 flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs"
                style={{ background: "rgba(230,127,250,0.12)", border: "1px solid rgba(230,127,250,0.25)" }}
              >
                <Folder className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "#e67efa" }} />
                <span className="text-white/90 truncate flex-1" title={workingFolder.name}>
                  {workingFolder.name}
                </span>
                <button
                  onClick={() => setWorkingFolder(null)}
                  className="p-0.5 rounded hover:bg-white/10 flex-shrink-0"
                  title="Remover pasta de trabalho"
                >
                  <X className="w-3 h-3 text-white/60" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleOpenDrivePicker}
                disabled={driveConnected === null}
                className="flex items-center gap-1.5 flex-1 px-2.5 py-1.5 rounded-lg text-xs transition-colors disabled:opacity-50"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px dashed rgba(255,255,255,0.2)",
                  color: "rgba(255,255,255,0.7)",
                }}
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Escolher pasta do Drive (opcional)</span>
              </button>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-6 pb-8">
              {/* Welcome */}
              <div className="text-center">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3"
                  style={{ background: "#e67efa15" }}
                >
                  <Sparkles className="w-6 h-6" style={{ color: "#e67efa" }} />
                </div>
                <p className="text-sm font-semibold" style={{ color: COLOR.primaryText }}>
                  O que posso fazer por ti?
                </p>
                <p className="text-xs mt-1" style={{ color: COLOR.secondaryText }}>
                  Cria, lista e gere tarefas por linguagem natural.
                </p>
              </div>

              {/* Suggestions */}
              <div className="w-full flex flex-col gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="w-full text-left px-3 py-2.5 rounded-xl border text-xs transition-all hover:shadow-sm"
                    style={{
                      background: "#FFFFFF",
                      borderColor: COLOR.border,
                      color: COLOR.primaryText,
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} onToggleTool={toggleTool} />
          ))}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div
          className="flex-shrink-0 border-t p-3"
          style={{ background: "#FFFFFF", borderColor: COLOR.border }}
        >
          <div
            className="flex items-end gap-2 rounded-xl border px-3 py-2 transition-colors focus-within:border-purple-400"
            style={{ borderColor: COLOR.border }}
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escreve um comando… (Enter para enviar)"
              rows={1}
              disabled={isLoading}
              className="flex-1 bg-transparent resize-none focus:outline-none text-sm leading-5"
              style={{
                color: COLOR.primaryText,
                maxHeight: 120,
                minHeight: 24,
              }}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isLoading}
              className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all"
              style={{
                background: input.trim() && !isLoading ? "#e67efa" : "#E5E7EB",
                cursor: input.trim() && !isLoading ? "pointer" : "not-allowed",
              }}
            >
              {isLoading ? (
                <LoopSpinner className="w-4 h-4 text-white" />
              ) : (
                <Send className="w-4 h-4" style={{ color: input.trim() ? "#1a0d2c" : "#9CA3AF" }} />
              )}
            </button>
          </div>
          <p className="text-center text-xs mt-2" style={{ color: COLOR.placeholder }}>
            Shift+Enter para nova linha
          </p>
        </div>
      </div>

      <DrivePickerModal
        open={drivePickerOpen}
        onClose={() => setDrivePickerOpen(false)}
        onSelect={(picked) => {
          // Only folders are useful as a working folder
          if (picked.mimeType === "application/vnd.google-apps.folder") {
            setWorkingFolder({ id: picked.id, name: picked.name });
          }
          setDrivePickerOpen(false);
        }}
      />

      <ConnectDrivePrompt
        open={showConnectPrompt}
        onClose={() => setShowConnectPrompt(false)}
        isAdmin={driveCanManage}
      />
    </>
  );
}
