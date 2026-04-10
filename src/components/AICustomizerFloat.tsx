"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2, X, Send } from "lucide-react";

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "applied"; summary: string }
  | { kind: "unsupported"; explanation: string }
  | { kind: "error"; message: string };

export default function AICustomizerFloat() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  async function submit() {
    if (!prompt.trim()) return;
    setStatus({ kind: "loading" });
    try {
      const res = await fetch("/api/looptools/customize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const json = await res.json();

      if (!res.ok) {
        setStatus({
          kind: "error",
          message: json?.error ?? "Algo correu mal.",
        });
        return;
      }

      if (json.kind === "patch") {
        setStatus({ kind: "applied", summary: json.summary });
        setPrompt("");
        router.refresh();
      } else if (json.kind === "unsupported") {
        setStatus({ kind: "unsupported", explanation: json.explanation });
      }
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : "Erro desconhecido.",
      });
    }
  }

  return (
    <div className="fixed bottom-6 right-6 z-[9999]" ref={panelRef}>
      {/* Floating panel */}
      {open && (
        <div
          className="absolute bottom-16 right-0 w-[360px] rounded-xl border shadow-2xl backdrop-blur-lg"
          style={{
            borderColor: "rgba(255,255,255,0.1)",
            background: "rgba(26,13,44,0.95)",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between border-b px-4 py-3"
            style={{ borderColor: "rgba(255,255,255,0.1)" }}
          >
            <div className="flex items-center gap-2">
              <div
                className="flex h-7 w-7 items-center justify-center rounded-lg"
                style={{
                  background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
                }}
              >
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Assistente IA
                </p>
                <p className="text-xs" style={{ color: "#9ca3af" }}>
                  Personaliza o teu sistema
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-white/10"
            >
              <X className="h-4 w-4 text-gray-400" />
            </button>
          </div>

          {/* Body */}
          <div className="flex flex-col gap-3 p-4">
            <p className="text-xs" style={{ color: "#9ca3af" }}>
              Descreve o que queres mudar: nome, cores, logotipo, e mais.
            </p>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='Ex.: "Mudar a cor principal para azul e o nome para Studio Criativo."'
              rows={3}
              disabled={status.kind === "loading"}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              className="w-full resize-none rounded-lg border bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-purple-500"
              style={{ borderColor: "rgba(255,255,255,0.15)" }}
            />

            {status.kind === "applied" && (
              <StatusLine
                tone="success"
                title="Aplicado"
                description={status.summary}
                onClose={() => setStatus({ kind: "idle" })}
              />
            )}
            {status.kind === "unsupported" && (
              <StatusLine
                tone="warning"
                title="Não consegui fazer isso"
                description={status.explanation}
                onClose={() => setStatus({ kind: "idle" })}
              />
            )}
            {status.kind === "error" && (
              <StatusLine
                tone="error"
                title="Erro"
                description={status.message}
                onClose={() => setStatus({ kind: "idle" })}
              />
            )}

            <div className="flex justify-end">
              <button
                onClick={submit}
                disabled={!prompt.trim() || status.kind === "loading"}
                className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-all disabled:opacity-50"
                style={{
                  background:
                    !prompt.trim() || status.kind === "loading"
                      ? "#4b5563"
                      : "linear-gradient(135deg, #8b5cf6, #6366f1)",
                }}
              >
                {status.kind === "loading" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    A pensar…
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Aplicar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="group flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-all duration-200 hover:scale-105 hover:shadow-xl"
        style={{
          background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
        }}
        aria-label={open ? "Fechar assistente IA" : "Abrir assistente IA"}
      >
        {open ? (
          <X className="h-6 w-6 text-white transition-transform" />
        ) : (
          <Sparkles className="h-6 w-6 text-white transition-transform group-hover:scale-110" />
        )}
      </button>
    </div>
  );
}

function StatusLine({
  tone,
  title,
  description,
  onClose,
}: {
  tone: "success" | "warning" | "error";
  title: string;
  description: string;
  onClose: () => void;
}) {
  const colors = {
    success: { border: "rgba(16,185,129,0.3)", bg: "rgba(16,185,129,0.1)" },
    warning: { border: "rgba(245,158,11,0.3)", bg: "rgba(245,158,11,0.1)" },
    error: { border: "rgba(239,68,68,0.3)", bg: "rgba(239,68,68,0.1)" },
  };

  return (
    <div
      className="flex items-start justify-between gap-3 rounded-md border p-3 text-sm"
      style={{
        borderColor: colors[tone].border,
        background: colors[tone].bg,
      }}
    >
      <div>
        <p className="font-medium text-white">{title}</p>
        <p style={{ color: "#9ca3af" }}>{description}</p>
      </div>
      <button
        onClick={onClose}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded transition-colors hover:bg-white/10"
      >
        <X className="h-3.5 w-3.5 text-gray-400" />
      </button>
    </div>
  );
}
