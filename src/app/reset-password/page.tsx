"use client";
import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, CheckCircle2, AlertCircle } from "lucide-react";
import Link from "next/link";
import LoopSpinner from "@/components/LoopSpinner";

function LoopLogoLarge() {
  return (
    <div className="flex items-center justify-center gap-1">
      <span style={{ fontFamily: "Arial, sans-serif", fontWeight: 900, fontSize: 36, color: "#1a0d2c", letterSpacing: 4 }}>L</span>
      <svg viewBox="0 0 72 28" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ height: 32 }}>
        <path d="M54 14 C54 7, 43 2.5, 36 7 C31 10, 28 16, 22 19.5 C16 23, 9 21, 9 14 C9 7, 16 4, 22 4 C28 4, 31 10, 36 13.5 C41 17, 48 21.5, 54 14Z"
          fill="none" stroke="#e67efa" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span style={{ fontFamily: "Arial, sans-serif", fontWeight: 900, fontSize: 36, color: "#1a0d2c", letterSpacing: 4 }}>P</span>
    </div>
  );
}

function ResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const welcome = searchParams.get("welcome") === "1";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) { setError("As senhas não coincidem."); return; }
    if (password.length < 6) { setError("A senha deve ter pelo menos 6 caracteres."); return; }
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDone(true);
      setTimeout(() => router.push("/login"), 3000);
    } catch (err: any) {
      setError(err.message || "Erro ao redefinir senha");
    } finally { setLoading(false); }
  }

  if (!token) {
    return (
      <div className="text-center">
        <AlertCircle className="w-12 h-12 mx-auto mb-3 text-red-400" />
        <p className="font-semibold text-[#1a0d2c] mb-2">Link inválido</p>
        <p className="text-sm text-slate-500 mb-4">Este link não é válido.</p>
        <Link href="/login" className="text-sm font-bold" style={{ color: "#e67efa" }}>Voltar ao login</Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="text-center">
        <CheckCircle2 className="w-14 h-14 mx-auto mb-3" style={{ color: "#e67efa" }} />
        <p className="font-bold text-[#1a0d2c] text-lg mb-2">
          {welcome ? "Tudo pronto!" : "Senha redefinida!"}
        </p>
        <p className="text-sm text-slate-500">A redirecionar para o login...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold mb-1" style={{ color: "#1a0d2c" }}>
          {welcome ? "Bem-vindo ao Loop" : "Nova senha"}
        </h2>
        <p className="text-sm mb-6" style={{ color: "#94a3b8" }}>
          {welcome
            ? "A tua conta está pronta. Define uma senha para entrares no teu workspace."
            : "Escolhe uma nova senha para a tua conta."}
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium mb-1.5" style={{ color: "#1a0d2c" }}>Nova senha</label>
        <div className="relative">
          <input type={showPwd ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required
            className="w-full px-4 py-2.5 pr-11 border border-slate-200 rounded-lg text-sm focus:outline-none"
            onFocus={(e) => (e.target.style.boxShadow = "0 0 0 3px rgba(230,127,250,0.25)")}
            onBlur={(e) => (e.target.style.boxShadow = "none")}
            placeholder="Mínimo 6 caracteres" />
          <button type="button" onClick={() => setShowPwd(v => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1.5" style={{ color: "#1a0d2c" }}>Confirmar nova senha</label>
        <div className="relative">
          <input type={showConfirm ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} required
            className="w-full px-4 py-2.5 pr-11 border border-slate-200 rounded-lg text-sm focus:outline-none"
            onFocus={(e) => (e.target.style.boxShadow = "0 0 0 3px rgba(230,127,250,0.25)")}
            onBlur={(e) => (e.target.style.boxShadow = "none")}
            placeholder="Repete a nova senha" />
          <button type="button" onClick={() => setShowConfirm(v => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <button type="submit" disabled={loading}
        className="w-full flex items-center justify-center gap-2 font-bold py-3 rounded-lg text-sm disabled:opacity-50 transition-opacity"
        style={{ background: "#e67efa", color: "#1a0d2c" }}>
        {loading ? <><LoopSpinner className="w-4 h-4" /> Salvando...</> :"Salvar nova senha"}
      </button>

      <div className="text-center">
        <Link href="/login" className="text-xs" style={{ color: "#94a3b8" }}>Voltar ao login</Link>
      </div>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "#f7f4fc" }}>
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8"><LoopLogoLarge /></div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8">
          <Suspense fallback={<div className="text-center text-slate-400">A carregar...</div>}>
            <ResetForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
