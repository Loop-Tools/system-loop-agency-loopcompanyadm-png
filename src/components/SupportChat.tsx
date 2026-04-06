"use client";
import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Loader2, ExternalLink } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const WHATSAPP_URL = `https://wa.me/${process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "351926214798"}?text=Ol%C3%A1%2C%20preciso%20de%20suporte%20no%20Loop!`;

export default function SupportChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  function sendQuickQuestion(q: string) {
    setInput(q);
    // Use ref to bypass stale closure
    setTimeout(() => {
      sendMessage(q);
    }, 0);
  }

  async function handleSend() {
    const text = input.trim();
    if (!text || streaming) return;
    sendMessage(text);
  }

  async function sendMessage(text: string) {
    if (!text.trim() || streaming) return;

    const userMsg: Message = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setStreaming(true);

    // Add empty assistant message for streaming
    setMessages([...newMessages, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!res.ok) throw new Error("Erro");

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n").filter(l => l.startsWith("data: "));

          for (const line of lines) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.text) {
                fullText += data.text;
                setMessages(prev => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { role: "assistant", content: fullText };
                  return updated;
                });
              }
              if (data.error) {
                fullText = data.error;
                setMessages(prev => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { role: "assistant", content: fullText };
                  return updated;
                });
              }
            } catch { /* skip */ }
          }
        }
      }
    } catch {
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "assistant",
          content: "Desculpe, ocorreu um erro. Tente novamente ou fale com o suporte via WhatsApp.",
        };
        return updated;
      });
    } finally {
      setStreaming(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <>
      {/* Chat window */}
      {open && (
        <div
          className="fixed bottom-[72px] sm:bottom-6 left-2 right-2 sm:left-auto sm:right-20 z-40 sm:w-[380px] rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.08)", maxHeight: "min(520px, 65vh)" }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 flex-shrink-0" style={{ background: "#1a0d2c" }}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "rgba(230,127,250,0.2)" }}>
                <MessageCircle className="w-4 h-4" style={{ color: "#e67efa" }} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Suporte Loop Tools</p>
                <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.5)" }}>Assistente IA</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1 rounded-lg hover:bg-white/10 transition-colors">
              <X className="w-4 h-4" style={{ color: "rgba(255,255,255,0.5)" }} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3" style={{ minHeight: "200px" }}>
            {messages.length === 0 && (
              <div className="text-center py-6">
                <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center" style={{ background: "rgba(230,127,250,0.1)" }}>
                  <MessageCircle className="w-6 h-6" style={{ color: "#b870fc" }} />
                </div>
                <p className="text-sm font-semibold text-slate-700 mb-1">Como posso ajudar?</p>
                <p className="text-xs text-slate-400">Pergunte sobre funcionalidades, fluxos de aprovação, configurações, etc.</p>

                {/* Quick questions */}
                <div className="mt-4 space-y-1.5">
                  {[
                    "Como funciona o fluxo de aprovação?",
                    "Como notifico o cliente?",
                    "Como adiciono um colaborador?",
                  ].map(q => (
                    <button key={q} onClick={() => sendQuickQuestion(q)}
                      className="block w-full text-left text-xs px-3 py-2 rounded-lg transition-colors hover:bg-slate-50 text-slate-600"
                      style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "rounded-br-md"
                      : "rounded-bl-md"
                  }`}
                  style={
                    msg.role === "user"
                      ? { background: "#1a0d2c", color: "#fff" }
                      : { background: "#f1f5f9", color: "#1e293b" }
                  }
                >
                  {msg.content || (streaming && i === messages.length - 1 && (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                  ))}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* WhatsApp escalation */}
          <div className="px-4 pb-2">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 w-full py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-green-50"
              style={{ color: "#25D366", border: "1px solid rgba(37,211,102,0.2)" }}
            >
              <ExternalLink className="w-3 h-3" />
              Falar com atendente humano via WhatsApp
            </a>
          </div>

          {/* Input */}
          <div className="px-3 pb-3 pt-1 flex-shrink-0">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Escreva a sua dúvida..."
                rows={1}
                disabled={streaming}
                className="flex-1 px-3 py-2 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#b870fc] disabled:opacity-50"
                style={{ border: "1px solid rgba(0,0,0,0.1)", maxHeight: "80px" }}
              />
              <button
                onClick={handleSend}
                disabled={streaming || !input.trim()}
                className="p-2.5 rounded-xl text-white disabled:opacity-40 transition-opacity flex-shrink-0"
                style={{ background: "#1a0d2c" }}
              >
                {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating button */}
      <button
        onClick={() => setOpen(v => !v)}
        className="hidden sm:flex fixed bottom-6 right-6 z-30 items-center gap-2 px-4 py-3 rounded-full shadow-lg font-semibold text-sm transition-all hover:opacity-90 active:scale-95"
        style={{ background: open ? "#1a0d2c" : "#b870fc", color: "#fff" }}
        title="Suporte"
      >
        {open ? <X className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
        <span>{open ? "Fechar" : "Suporte"}</span>
      </button>
    </>
  );
}
