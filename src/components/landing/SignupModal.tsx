"use client";
import { useState } from "react";
import { Eye, EyeOff, Mail, X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function SignupModal({ open, onClose }: Props) {
  const [form, setForm] = useState({ name: "", email: "", password: "", companyName: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);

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

  function handleClose() {
    if (created) {
      setCreated(false);
      setForm({ name: "", email: "", password: "", companyName: "" });
      setError("");
    }
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
      <div
        className="rounded-2xl w-full max-w-md shadow-2xl relative"
        style={{ background: "#fff" }}
      >
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-slate-400"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-8">
          {created ? (
            <div className="text-center py-4">
              <Mail className="w-14 h-14 mx-auto mb-4" style={{ color: "#b870fc" }} />
              <h2 className="text-xl font-bold mb-2" style={{ color: "#1a0d2c" }}>Verifique o seu email</h2>
              <p className="text-sm text-slate-500 mb-2">Enviámos um link de verificação para:</p>
              <p className="text-sm font-semibold mb-4" style={{ color: "#1a0d2c" }}>{form.email}</p>
              <p className="text-sm text-slate-500 mb-6">
                Clique no link no email para ativar a sua conta. O link é válido por 24 horas.
              </p>
              <button
                onClick={handleClose}
                className="inline-block font-bold py-3 px-8 rounded-lg text-sm transition-opacity hover:opacity-90"
                style={{ background: "#b870fc", color: "#fff" }}
              >
                Entendido
              </button>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold mb-1" style={{ color: "#1a0d2c" }}>Criar conta</h2>
              <p className="text-sm mb-6" style={{ color: "#94a3b8" }}>14 dias grátis em qualquer plano</p>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>
                )}

                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: "#1a0d2c" }}>Nome da agência</label>
                  <input type="text" value={form.companyName} onChange={(e) => setField("companyName", e.target.value)} required
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#b870fc]"
                    placeholder="Ex: Agência Digital 360" />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: "#1a0d2c" }}>Seu nome</label>
                  <input type="text" value={form.name} onChange={(e) => setField("name", e.target.value)} required
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#b870fc]"
                    placeholder="Seu nome completo" />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: "#1a0d2c" }}>Email</label>
                  <input type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} required
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#b870fc]"
                    placeholder="seu@email.com" />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: "#1a0d2c" }}>Senha</label>
                  <div className="relative">
                    <input type={showPwd ? "text" : "password"} value={form.password} onChange={(e) => setField("password", e.target.value)} required
                      minLength={8}
                      className="w-full px-4 py-2.5 pr-11 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#b870fc]"
                      placeholder="Mínimo 8 caracteres" />
                    <button type="button" onClick={() => setShowPwd(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={loading}
                  className="w-full font-bold py-3 rounded-lg text-sm transition-opacity disabled:opacity-50 text-white"
                  style={{ background: "#b870fc" }}>
                  {loading ? "Criando conta..." : "Criar conta grátis"}
                </button>
              </form>

              <p className="mt-5 text-center text-xs" style={{ color: "#94a3b8" }}>
                Ao criar conta, concorda com os nossos Termos de Serviço e Política de Privacidade.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
