"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Mail, CheckCircle2 } from "lucide-react";
import Logo from "@/components/Logo";

export default function SignupPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "", companyName: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const router = useRouter();

  function setField(f: string, v: string) {
    setForm((p) => ({ ...p, [f]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao criar conta.");
      setCreated(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex" style={{ background: "#f7f4fc" }}>
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col items-center justify-center p-12" style={{ background: "#1a0d2c" }}>
        <Logo className="h-14 w-auto" />
        <p className="mt-6 text-center text-lg" style={{ color: "rgba(255,255,255,0.55)", maxWidth: 320, lineHeight: 1.7 }}>
          Aprovação de conteúdo simplificada.<br />Conecte sua equipe aos clientes.
        </p>
        <div className="mt-12 flex gap-3">
          {["Aprovar", "Agendar", "Publicar"].map((label) => (
            <span key={label} className="text-xs px-3 py-1.5 rounded-full font-semibold"
              style={{ background: "rgba(230,127,250,0.15)", color: "#e67efa", border: "1px solid rgba(230,127,250,0.3)" }}>
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center px-4 py-6 sm:p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex justify-center mb-8"><Logo className="h-14 w-auto" /></div>

          {created ? (
            <div className="text-center py-4">
              <Mail className="w-14 h-14 mx-auto mb-4" style={{ color: "#e67efa" }} />
              <h2 className="text-xl font-bold mb-2" style={{ color: "#1a0d2c" }}>Verifique o seu email</h2>
              <p className="text-sm text-slate-500 mb-2">
                Enviámos um link de verificação para:
              </p>
              <p className="text-sm font-semibold mb-6" style={{ color: "#1a0d2c" }}>{form.email}</p>
              <p className="text-sm text-slate-500 mb-6">
                Clique no link no email para ativar a sua conta. O link é válido por 24 horas.
              </p>
              <Link
                href="/login"
                className="inline-block font-bold py-3 px-8 rounded-lg text-sm transition-opacity hover:opacity-90"
                style={{ background: "#e67efa", color: "#1a0d2c" }}
              >
                Ir para Login
              </Link>
            </div>
          ) : (
          <>
          <h2 className="text-2xl font-bold mb-1" style={{ color: "#1a0d2c" }}>Criar conta</h2>
          <p className="text-sm mb-8" style={{ color: "#94a3b8" }}>14 dias grátis · Cancele quando quiser</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "#1a0d2c" }}>Nome da agência</label>
              <input type="text" value={form.companyName} onChange={(e) => setField("companyName", e.target.value)} required
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none"
                style={{ transition: "box-shadow 0.15s" }}
                onFocus={(e) => (e.target.style.boxShadow = "0 0 0 3px rgba(230,127,250,0.25)")}
                onBlur={(e) => (e.target.style.boxShadow = "none")}
                placeholder="Ex: Agência Digital 360" />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "#1a0d2c" }}>Seu nome</label>
              <input type="text" value={form.name} onChange={(e) => setField("name", e.target.value)} required
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none"
                style={{ transition: "box-shadow 0.15s" }}
                onFocus={(e) => (e.target.style.boxShadow = "0 0 0 3px rgba(230,127,250,0.25)")}
                onBlur={(e) => (e.target.style.boxShadow = "none")}
                placeholder="Seu nome completo" />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "#1a0d2c" }}>Email</label>
              <input type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} required
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none"
                style={{ transition: "box-shadow 0.15s" }}
                onFocus={(e) => (e.target.style.boxShadow = "0 0 0 3px rgba(230,127,250,0.25)")}
                onBlur={(e) => (e.target.style.boxShadow = "none")}
                placeholder="seu@email.com" />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "#1a0d2c" }}>Senha</label>
              <div className="relative">
                <input type={showPwd ? "text" : "password"} value={form.password} onChange={(e) => setField("password", e.target.value)} required
                  minLength={8}
                  className="w-full px-4 py-2.5 pr-11 border border-slate-200 rounded-lg text-sm focus:outline-none"
                  onFocus={(e) => (e.target.style.boxShadow = "0 0 0 3px rgba(230,127,250,0.25)")}
                  onBlur={(e) => (e.target.style.boxShadow = "none")}
                  placeholder="Mínimo 8 caracteres" />
                <button type="button" onClick={() => setShowPwd(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="w-full font-bold py-3 rounded-lg text-sm transition-opacity disabled:opacity-50"
              style={{ background: "#e67efa", color: "#1a0d2c" }}>
              {loading ? "Criando conta..." : "Criar conta grátis"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm" style={{ color: "#94a3b8" }}>
            Já tem conta?{" "}
            <Link href="/login" className="font-medium transition-opacity hover:opacity-70" style={{ color: "#e67efa" }}>
              Entrar
            </Link>
          </p>
          </>
          )}
        </div>
      </div>
    </div>
  );
}
