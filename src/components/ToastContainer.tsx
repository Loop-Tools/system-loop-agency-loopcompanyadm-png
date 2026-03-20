"use client";
import { useState, useEffect, useCallback } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { ToastType } from "@/lib/toast";

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

let nextId = 0;

export default function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    function handler(e: Event) {
      const { message, type } = (e as CustomEvent).detail as { message: string; type: ToastType };
      const id = ++nextId;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => remove(id), 4000);
    }
    window.addEventListener("loop:toast", handler);
    return () => window.removeEventListener("loop:toast", handler);
  }, [remove]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 right-4 sm:right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-start gap-3 bg-white border rounded-xl shadow-lg px-4 py-3 pointer-events-auto animate-in slide-in-from-right-4 fade-in duration-200"
          style={{
            borderColor: t.type === "error" ? "#fca5a5" : t.type === "success" ? "#86efac" : "#e2e8f0",
          }}
        >
          <div className="flex-shrink-0 mt-0.5">
            {t.type === "success" && <CheckCircle2 className="w-4 h-4 text-green-500" />}
            {t.type === "error"   && <XCircle      className="w-4 h-4 text-red-500" />}
            {t.type === "info"    && <Info          className="w-4 h-4 text-slate-400" />}
          </div>
          <p className="text-sm text-slate-700 flex-1">{t.message}</p>
          <button onClick={() => remove(t.id)} className="flex-shrink-0 text-slate-300 hover:text-slate-500 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
