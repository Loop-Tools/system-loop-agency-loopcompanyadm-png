"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/Logo";
import { CheckCircle2, XCircle, Mail } from "lucide-react";
import LoopSpinner from "@/components/LoopSpinner";

function VerifyContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error" | "no-token">(
    token ? "loading" : "no-token"
  );
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!token) return;
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        if (res.ok) {
          setStatus("success");
        } else {
          const data = await res.json().catch(() => ({}));
          setErrorMsg(data.error || "Token inválido ou expirado.");
          setStatus("error");
        }
      })
      .catch(() => {
        setErrorMsg("Erro ao verificar email. Tente novamente.");
        setStatus("error");
      });
  }, [token]);

  if (status === "loading") {
    return (
      <div className="text-center">
        <LoopSpinner className="w-12 h-12 mx-auto mb-4" style={{ color: "#e67efa" }} />
        <h2 className="text-xl font-bold mb-2" style={{ color: "#1a0d2c" }}>Verificando email...</h2>
        <p className="text-sm text-slate-500">Aguarde um momento.</p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4 text-green-500" />
        <h2 className="text-xl font-bold mb-2" style={{ color: "#1a0d2c" }}>Email verificado!</h2>
        <p className="text-sm text-slate-500 mb-6">
          A sua conta foi ativada com sucesso. Pode fazer login agora.
        </p>
        <Link
          href="/login"
          className="inline-block font-bold py-3 px-8 rounded-lg text-sm transition-opacity hover:opacity-90"
          style={{ background: "#e67efa", color: "#1a0d2c" }}
        >
          Fazer Login
        </Link>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="text-center">
        <XCircle className="w-16 h-16 mx-auto mb-4 text-red-400" />
        <h2 className="text-xl font-bold mb-2" style={{ color: "#1a0d2c" }}>Verificação falhou</h2>
        <p className="text-sm text-slate-500 mb-6">{errorMsg}</p>
        <Link
          href="/login"
          className="inline-block font-bold py-3 px-8 rounded-lg text-sm transition-opacity hover:opacity-90"
          style={{ background: "#e67efa", color: "#1a0d2c" }}
        >
          Ir para Login
        </Link>
      </div>
    );
  }

  // no-token
  return (
    <div className="text-center">
      <Mail className="w-16 h-16 mx-auto mb-4 text-slate-300" />
      <h2 className="text-xl font-bold mb-2" style={{ color: "#1a0d2c" }}>Nenhum token fornecido</h2>
      <p className="text-sm text-slate-500 mb-6">
        Verifique o link no email que recebeu.
      </p>
      <Link
        href="/login"
        className="inline-block font-bold py-3 px-8 rounded-lg text-sm transition-opacity hover:opacity-90"
        style={{ background: "#e67efa", color: "#1a0d2c" }}
      >
        Ir para Login
      </Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "#f7f4fc" }}>
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <Logo className="h-14 w-auto" />
        </div>
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <Suspense fallback={
            <div className="text-center">
              <LoopSpinner className="w-12 h-12 mx-auto mb-4" style={{ color: "#e67efa" }} />
              <p className="text-sm text-slate-500">Carregando...</p>
            </div>
          }>
            <VerifyContent />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
