"use client";
import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, X, CheckCircle2, Mail } from "lucide-react";
import Link from "next/link";
import Logo from "@/components/Logo";

function RegistrationSuccess() {
  const searchParams = useSearchParams();
  if (searchParams.get("registered") !== "1") return null;
  return (
    <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
      Conta criada com sucesso! Faça login para continuar.
    </div>
  );
}

function MagicLinkExpired() {
  const searchParams = useSearchParams();
  const err = searchParams.get("error");
  if (err !== "magic_expired" && err !== "missing_token") return null;
  return (
    <div className="bg-amber-50 border border-amber-200 text-amber-700 px-4 py-3 rounded-lg text-sm">
      O link de acesso expirou ou é inválido. Faça login com as suas credenciais.
    </div>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const router = useRouter();

  // Forgot password
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotDone, setForgotDone] = useState(false);
  const [forgotError, setForgotError] = useState("");

  const [showVerification, setShowVerification] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendDone, setResendDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");

    // Check if email is verified before attempting login
    try {
      const check = await fetch("/api/auth/check-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      }).then(r => r.json()).catch(() => ({ verified: true }));

      if (!check.verified) {
        setShowVerification(true);
        setLoading(false);
        return;
      }
    } catch {}

    const result = await signIn("credentials", { email, password, redirect: false });
    if (result?.error) {
      setError("Email ou senha incorretos");
      setLoading(false);
    } else {
      router.push("/dashboard");
    }
  }

  async function handleResendVerification() {
    setResendLoading(true);
    await fetch("/api/auth/resend-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setResendLoading(false);
    setResendDone(true);
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    setForgotLoading(true);
    setForgotError("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao enviar.");
      setForgotDone(true);
    } catch (err: any) {
      setForgotError(err.message || "Erro ao enviar. Tente novamente.");
    } finally { setForgotLoading(false); }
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

          <h2 className="text-2xl font-bold mb-1" style={{ color: "#1a0d2c" }}>Bem-vindo</h2>
          <p className="text-sm mb-8" style={{ color: "#94a3b8" }}>Faça login para acessar o painel</p>

          {showVerification ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-center">
              <Mail className="w-10 h-10 mx-auto mb-3 text-amber-500" />
              <h3 className="font-bold text-[#1a0d2c] mb-1">Verifique o seu email</h3>
              <p className="text-sm text-slate-600 mb-4">
                Enviámos um link de verificação para <strong>{email}</strong>. Verifique a sua caixa de entrada para ativar a conta.
              </p>
              {resendDone ? (
                <p className="text-sm text-green-600 font-medium flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Email reenviado!
                </p>
              ) : (
                <button
                  onClick={handleResendVerification}
                  disabled={resendLoading}
                  className="text-sm font-medium transition-opacity hover:opacity-70 disabled:opacity-50"
                  style={{ color: "#e67efa" }}
                >
                  {resendLoading ? "Enviando..." : "Reenviar email de verificação"}
                </button>
              )}
              <button
                onClick={() => { setShowVerification(false); setResendDone(false); }}
                className="block mx-auto mt-3 text-xs text-slate-400 hover:text-slate-600 transition-colors"
              >
                Voltar ao login
              </button>
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Suspense>
              <RegistrationSuccess />
              <MagicLinkExpired />
            </Suspense>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>
            )}
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "#1a0d2c" }}>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none"
                style={{ transition: "box-shadow 0.15s" }}
                onFocus={(e) => (e.target.style.boxShadow = "0 0 0 3px rgba(230,127,250,0.25)")}
                onBlur={(e) => (e.target.style.boxShadow = "none")}
                placeholder="seu@email.com" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium" style={{ color: "#1a0d2c" }}>Senha</label>
                <button type="button" onClick={() => { setForgotOpen(true); setForgotDone(false); setForgotEmail(""); }}
                  className="text-xs font-medium transition-opacity hover:opacity-70" style={{ color: "#e67efa" }}>
                  Esqueceu a senha?
                </button>
              </div>
              <div className="relative">
                <input type={showPwd ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required
                  className="w-full px-4 py-2.5 pr-11 border border-slate-200 rounded-lg text-sm focus:outline-none"
                  onFocus={(e) => (e.target.style.boxShadow = "0 0 0 3px rgba(230,127,250,0.25)")}
                  onBlur={(e) => (e.target.style.boxShadow = "none")}
                  placeholder="••••••••" />
                <button type="button" onClick={() => setShowPwd(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full font-bold py-3 rounded-lg text-sm transition-opacity disabled:opacity-50"
              style={{ background: "#e67efa", color: "#1a0d2c" }}>
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>
          )}

          <p className="mt-6 text-center text-sm" style={{ color: "#94a3b8" }}>
            Não tem conta?{" "}
            <Link href="/signup" className="font-medium transition-opacity hover:opacity-70" style={{ color: "#e67efa" }}>
              Criar conta grátis
            </Link>
          </p>
        </div>
      </div>

      {/* Forgot password modal */}
      {forgotOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-[#1a0d2c] text-lg">Recuperar senha</h2>
              <button onClick={() => setForgotOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            {forgotDone ? (
              <div className="text-center py-4">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-3" style={{ color: "#e67efa" }} />
                <p className="font-semibold text-[#1a0d2c] mb-2">Email enviado!</p>
                <p className="text-sm text-slate-500">Verifica a tua caixa de entrada. Enviámos um link para redefinires a senha.</p>
                <button onClick={() => setForgotOpen(false)}
                  className="mt-5 w-full font-bold py-2.5 rounded-lg text-sm"
                  style={{ background: "#e67efa", color: "#1a0d2c" }}>
                  Fechar
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgot} className="space-y-4">
                <p className="text-sm text-slate-500">Introduz o teu email e enviaremos um link para redefinires a senha.</p>
                {forgotError && (
                  <div className="bg-red-50 border border-red-200 text-red-600 px-3 py-2 rounded-lg text-sm">{forgotError}</div>
                )}
                <div>
                  <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Email</label>
                  <input type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} required
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                    placeholder="seu@email.com" />
                </div>
                <button type="submit" disabled={forgotLoading}
                  className="w-full font-bold py-2.5 rounded-lg text-sm disabled:opacity-50 transition-opacity"
                  style={{ background: "#e67efa", color: "#1a0d2c" }}>
                  {forgotLoading ? "Enviando..." : "Enviar pedido"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
