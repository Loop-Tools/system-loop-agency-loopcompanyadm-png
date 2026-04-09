"use client";

import { HardDrive, Lock } from "lucide-react";

interface Props {
  canConnect: boolean;
  errorParam?: string | null;
  errorDetail?: string | null;
}

const ERROR_MESSAGES: Record<string, string> = {
  forbidden: "Apenas ADMIN pode conectar o Drive.",
  missing_code: "Código de autorização ausente.",
  bad_state: "Sessão inválida. Tente novamente.",
  no_refresh_token: "O Google não retornou o refresh token. Tente novamente.",
  auth_failed: "Falha ao autenticar com o Google.",
};

export default function ConnectDriveCard({ canConnect, errorParam, errorDetail }: Props) {
  const errorMsg = errorParam ? ERROR_MESSAGES[errorParam] || "Erro na conexão." : null;

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 rounded-xl bg-violet-100 flex items-center justify-center">
          <HardDrive className="w-6 h-6 text-violet-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Conectar Google Drive</h2>
          <p className="text-sm text-slate-500">Conecte uma conta Google para gerir arquivos</p>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          <div>{errorMsg}</div>
          {errorDetail && (
            <div className="mt-2 font-mono text-[11px] text-rose-600 break-all">
              {errorDetail}
            </div>
          )}
        </div>
      )}

      <div className="space-y-3 text-sm text-slate-600 mb-6">
        <p>
          Ao conectar, a equipa deste tenant poderá visualizar e fazer upload de arquivos
          diretamente no Google Drive da conta escolhida.
        </p>
        <p>
          Clientes podem ver e baixar arquivos, mas <strong>não conseguem deletar nem renomear</strong>.
          Apenas colaboradores e admins podem modificar.
        </p>
      </div>

      {canConnect ? (
        <a
          href="/api/auth/google/connect"
          className="inline-flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-medium transition"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6.5 2l5.5 9.5L6.5 21 1 11.5 6.5 2zm11 0L23 11.5 17.5 21 12 11.5 17.5 2zm-11 19h11L20 15H4l2.5 6z" />
          </svg>
          Conectar com Google Drive
        </a>
      ) : (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
          <Lock className="w-4 h-4" />
          Apenas um ADMIN pode conectar o Drive deste tenant.
        </div>
      )}
    </div>
  );
}
