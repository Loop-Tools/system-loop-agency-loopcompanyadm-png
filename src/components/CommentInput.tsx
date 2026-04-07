"use client";
import { useRef, useState, useEffect, useCallback } from "react";
import { Paperclip, Link2, ImagePlus, X, Send, Video, AtSign } from "lucide-react";
import LoopSpinner from "@/components/LoopSpinner";

export interface Attachment { url: string; type: "image" | "video" | "link"; }
export interface MentionUser { id: string; name: string; email: string; avatar?: string | null; }

interface Props {
  onSend: (text: string, attachment: Attachment | null) => Promise<void>;
  placeholder?: string;
  disabled?: boolean;
  rows?: number;
  className?: string;
  mentionUsers?: MentionUser[];
}

export default function CommentInput({ onSend, placeholder = "Adicionar comentário...", disabled, rows = 2, className = "", mentionUsers = [] }: Props) {
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [attachMenu, setAttachMenu] = useState(false);
  const [linkInput, setLinkInput] = useState(false);
  const [linkValue, setLinkValue] = useState("");
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);

  // Mention state
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionDropdown, setMentionDropdown] = useState<MentionUser[]>([]);
  const [mentionIndex, setMentionIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Detect @mention query from current cursor position
  const detectMention = useCallback((val: string, cursor: number) => {
    const before = val.slice(0, cursor);
    const match = before.match(/@([\w\u00C0-\u024F]*)$/);
    if (match) {
      const query = match[1].toLowerCase();
      setMentionQuery(query);
      if (mentionUsers.length > 0) {
        const filtered = mentionUsers.filter(u =>
          u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query)
        ).slice(0, 6);
        setMentionDropdown(filtered);
        setMentionIndex(0);
      }
    } else {
      setMentionQuery(null);
      setMentionDropdown([]);
    }
  }, [mentionUsers]);

  // Auto-grow textarea
  const autoGrow = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }, []);

  useEffect(() => { autoGrow(); }, [text, autoGrow]);

  function handleTextChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const val = e.target.value;
    setText(val);
    detectMention(val, e.target.selectionStart ?? val.length);
  }

  function insertMention(user: MentionUser) {
    if (!textareaRef.current) return;
    const cursor = textareaRef.current.selectionStart ?? text.length;
    const before = text.slice(0, cursor);
    // Replace @query with @FullName
    const replaced = before.replace(/@([\w\u00C0-\u024F]*)$/, `@${user.name} `);
    const after = text.slice(cursor);
    const newText = replaced + after;
    setText(newText);
    setMentionQuery(null);
    setMentionDropdown([]);
    // Refocus textarea
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const pos = replaced.length;
        textareaRef.current.setSelectionRange(pos, pos);
      }
    }, 0);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Handle mention dropdown navigation
    if (mentionDropdown.length > 0) {
      if (e.key === "ArrowDown") { e.preventDefault(); setMentionIndex(i => Math.min(i + 1, mentionDropdown.length - 1)); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); setMentionIndex(i => Math.max(i - 1, 0)); return; }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        insertMention(mentionDropdown[mentionIndex]);
        return;
      }
      if (e.key === "Escape") { setMentionDropdown([]); setMentionQuery(null); return; }
    }
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setAttachMenu(false);
    try {
      const fd = new FormData(); fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      const type = file.type.startsWith("video/") ? "video" : "image";
      setAttachment({ url: data.url, type });
    } finally { setUploading(false); e.target.value = ""; }
  }

  function confirmLink() {
    const url = linkValue.trim();
    if (!url) return;
    setAttachment({ url, type: "link" });
    setLinkInput(false);
    setLinkValue("");
    setAttachMenu(false);
  }

  async function handleSend() {
    if (!text.trim() && !attachment) return;
    setSending(true);
    try {
      await onSend(text.trim(), attachment);
      setText("");
      setAttachment(null);
      setMentionDropdown([]);
      setMentionQuery(null);
    } finally { setSending(false); }
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Attachment preview */}
      {attachment && (
        <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg border border-slate-100">
          {attachment.type === "image" && <img src={attachment.url} alt="" className="w-12 h-8 object-cover rounded flex-shrink-0" />}
          {attachment.type === "video" && <Video className="w-4 h-4 text-slate-500 flex-shrink-0" />}
          {attachment.type === "link" && <Link2 className="w-4 h-4 text-slate-500 flex-shrink-0" />}
          <span className="text-xs text-slate-500 truncate flex-1 min-w-0">{attachment.url}</span>
          <button onClick={() => setAttachment(null)} className="text-slate-400 hover:text-slate-600 flex-shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Link input */}
      {linkInput && (
        <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg border border-slate-100">
          <Link2 className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <input autoFocus type="url" value={linkValue} onChange={(e) => setLinkValue(e.target.value)}
            placeholder="Cole o link aqui..."
            className="flex-1 text-sm bg-transparent focus:outline-none min-w-0"
            onKeyDown={(e) => { if (e.key === "Enter") confirmLink(); if (e.key === "Escape") { setLinkInput(false); setLinkValue(""); } }}
          />
          <button onClick={confirmLink} disabled={!linkValue.trim()} className="text-xs font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-40 flex-shrink-0">OK</button>
          <button onClick={() => { setLinkInput(false); setLinkValue(""); setAttachMenu(false); }} className="text-slate-400 flex-shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Input row */}
      <div className="flex gap-2 items-end relative">
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            rows={1}
            disabled={disabled || sending}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] resize-none overflow-hidden"
          />

          {/* Mention dropdown */}
          {mentionDropdown.length > 0 && (
            <div className="absolute bottom-full left-0 mb-1 bg-white rounded-xl shadow-lg border border-slate-100 py-1 w-56 z-50">
              <div className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Mencionar</div>
              {mentionDropdown.map((user, idx) => (
                <button key={user.id}
                  onClick={() => insertMention(user)}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors ${idx === mentionIndex ? "bg-[#fdf6ff] text-[#1a0d2c]" : "text-slate-600 hover:bg-slate-50"}`}
                >
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
                  ) : (
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                      style={{ background: "#1a0d2c", color: "#e67efa" }}>
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-medium truncate">{user.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{user.email}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1 flex-shrink-0">
          {/* Attach button */}
          <div className="relative">
            <input type="file" accept="image/*,video/*" className="hidden" ref={fileRef} onChange={handleFileChange} />
            <button type="button"
              onClick={() => { if (!attachment && !linkInput) setAttachMenu(v => !v); }}
              disabled={uploading || !!attachment}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-40"
              title="Anexar">
              {uploading ? <LoopSpinner className="w-4 h-4" /> : <Paperclip className="w-4 h-4" />}
            </button>
            {attachMenu && (
              <div className="absolute bottom-full right-0 mb-1 bg-white rounded-xl shadow-lg border border-slate-100 py-1 w-44 z-50">
                <button onClick={() => { setAttachMenu(false); setLinkInput(true); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors">
                  <Link2 className="w-4 h-4 text-slate-400" /> Link
                </button>
                <button onClick={() => { setAttachMenu(false); fileRef.current?.click(); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors">
                  <ImagePlus className="w-4 h-4 text-slate-400" /> Imagem / Vídeo
                </button>
              </div>
            )}
          </div>

          {/* Send button */}
          <button onClick={handleSend}
            disabled={sending || uploading || (!text.trim() && !attachment)}
            className="p-2 rounded-lg text-white disabled:opacity-40 transition-opacity"
            style={{ background: "#1a0d2c" }}>
            {sending ? <LoopSpinner className="w-4 h-4" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* @ hint */}
      {mentionUsers.length > 0 && (
        <p className="text-[10px] text-slate-400 flex items-center gap-1">
          <AtSign className="w-3 h-3" /> Digite @ para mencionar alguém
        </p>
      )}
    </div>
  );
}

/** Renders a single attachment inside a comment bubble */
export function CommentAttachment({ url, type }: { url: string; type: string }) {
  if (type === "image") {
    return (
      <a href={url} target="_blank" rel="noopener" className="block mt-2">
        <img src={url} alt="anexo" className="max-w-[220px] max-h-[160px] rounded-lg object-cover border border-slate-100" />
      </a>
    );
  }
  if (type === "video") {
    return <video src={url} controls className="mt-2 max-w-[220px] rounded-lg border border-slate-100" />;
  }
  return (
    <a href={url} target="_blank" rel="noopener"
      className="mt-2 flex items-center gap-1.5 text-blue-600 hover:underline text-sm">
      <Link2 className="w-3.5 h-3.5 flex-shrink-0" />
      <span className="truncate max-w-[200px]">{url}</span>
    </a>
  );
}

/** Renders comment text with highlighted @mentions and clickable URLs */
export function MentionText({ text, className = "" }: { text: string; className?: string }) {
  // Split by URLs and @mentions
  const regex = /(https?:\/\/[^\s<]+)|(@[\w\u00C0-\u024F][\w\u00C0-\u024F\s]*?)(?=\s@|\s*$|[.,;!?)}\]"]|\s(?![A-Z\u00C0-\u024F]))/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // Text before the match
    if (match.index > lastIndex) {
      parts.push(<span key={`t${lastIndex}`}>{text.slice(lastIndex, match.index)}</span>);
    }
    if (match[1]) {
      // URL
      parts.push(
        <a key={`u${match.index}`} href={match[1]} target="_blank" rel="noopener noreferrer"
          className="text-[#0073EA] hover:underline break-all" onClick={e => e.stopPropagation()}>
          {match[1]}
        </a>
      );
    } else if (match[2]) {
      // @mention
      parts.push(
        <span key={`m${match.index}`} className="font-semibold" style={{ color: "#e67efa" }}>
          {match[2]}
        </span>
      );
    }
    lastIndex = regex.lastIndex;
  }
  // Remaining text
  if (lastIndex < text.length) {
    parts.push(<span key={`t${lastIndex}`}>{text.slice(lastIndex)}</span>);
  }

  return <span className={className}>{parts}</span>;
}
