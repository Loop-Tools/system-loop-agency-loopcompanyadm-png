"use client";

import Link from "next/link";
import { HardDrive, X } from "lucide-react";

/**
 * Small modal shown when the user tries to pick something from Drive but
 * the tenant hasn't connected a Google Drive yet. Prompts the ADMIN to go
 * to the Drive page and connect.
 */
export default function ConnectDrivePrompt({
  open,
  onClose,
  isAdmin,
}: {
  open: boolean;
  onClose: () => void;
  isAdmin: boolean;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
              <HardDrive className="w-5 h-5 text-violet-600" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-800">
                Google Drive não conectado
              </h2>
              <p className="text-xs text-slate-500">
                Este tenant ainda não tem Drive conectado
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-600 mb-5">
          {isAdmin
            ? "Conecta a tua conta Google para poder escolher arquivos e pastas diretamente do Drive neste formulário."
            : "Pede a um ADMIN do tenant para conectar o Google Drive. Depois de conectado, poderás escolher arquivos e pastas diretamente aqui."}
        </p>

        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
          >
            Cancelar
          </button>
          {isAdmin && (
            <Link
              href="/dashboard/drive"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-medium"
            >
              <HardDrive className="w-4 h-4" />
              Conectar ao Drive
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
