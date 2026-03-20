"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { ToastType } from "@/lib/toast";

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

const DURATION = 4000;

let nextId = 0;

const ACCENT: Record<ToastType, string> = {
  success: "#10b981",
  error:   "#ef4444",
  info:    "#6366f1",
};

function Toast({ item, onRemove }: { item: ToastItem; onRemove: (id: number) => void }) {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(100);
  const startRef = useRef<number>(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    // mount → trigger slide-in
    const t = setTimeout(() => setVisible(true), 16);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    startRef.current = performance.now();
    function tick(now: number) {
      const elapsed = now - startRef.current;
      const pct = Math.max(0, 100 - (elapsed / DURATION) * 100);
      setProgress(pct);
      if (pct > 0) {
        rafRef.current = requestAnimationFrame(tick);
      }
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const dismiss = useCallback(() => {
    setVisible(false);
    setTimeout(() => onRemove(item.id), 300);
  }, [item.id, onRemove]);

  const accent = ACCENT[item.type];

  return (
    <div
      className="pointer-events-auto relative overflow-hidden rounded-xl flex items-start gap-3 px-4 py-3"
      style={{
        background: "#ffffff",
        boxShadow: "0 4px 20px rgba(0,0,0,0.10), 0 1px 4px rgba(0,0,0,0.06)",
        borderLeft: `4px solid ${accent}`,
        minWidth: "280px",
        maxWidth: "360px",
        transform: visible ? "translateX(0)" : "translateX(calc(100% + 24px))",
        opacity: visible ? 1 : 0,
        transition: "transform 0.3s cubic-bezier(0.34,1.56,0.64,1), opacity 0.25s ease",
      }}
    >
      <div className="flex-shrink-0 mt-0.5">
        {item.type === "success" && <CheckCircle2 className="w-4 h-4" style={{ color: accent }} />}
        {item.type === "error"   && <XCircle      className="w-4 h-4" style={{ color: accent }} />}
        {item.type === "info"    && <Info          className="w-4 h-4" style={{ color: accent }} />}
      </div>
      <p className="text-sm flex-1 leading-snug" style={{ color: "#1a0d2c" }}>{item.message}</p>
      <button
        onClick={dismiss}
        className="flex-shrink-0 transition-opacity hover:opacity-60"
        style={{ color: "#9ca3af" }}
      >
        <X className="w-4 h-4" />
      </button>

      {/* Progress bar */}
      <div
        className="absolute bottom-0 left-0 h-[2px] transition-none"
        style={{
          width: `${progress}%`,
          background: accent,
          opacity: 0.4,
          transition: "width 100ms linear",
        }}
      />
    </div>
  );
}

export default function ToastContainerV2() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    function handler(e: Event) {
      const { message, type } = (e as CustomEvent).detail as { message: string; type: ToastType };
      const id = ++nextId;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, DURATION + 400);
    }
    window.addEventListener("loop:toast", handler);
    return () => window.removeEventListener("loop:toast", handler);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <>
      {/* Desktop: top-right */}
      <div className="fixed top-4 right-4 z-[60] hidden sm:flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <Toast key={t.id} item={t} onRemove={remove} />
        ))}
      </div>

      {/* Mobile: bottom-center */}
      <div className="fixed bottom-20 left-4 right-4 z-[60] flex sm:hidden flex-col gap-2 pointer-events-none items-center">
        {toasts.map((t) => (
          <Toast key={t.id} item={t} onRemove={remove} />
        ))}
      </div>
    </>
  );
}
