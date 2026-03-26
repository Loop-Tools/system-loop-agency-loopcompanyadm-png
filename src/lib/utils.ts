import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const STATUS_LABELS: Record<string, string> = {
  PENDING: "Em análise",
  APPROVED: "Aprovado",
  SCHEDULED: "Programado",
  PUBLISHED: "Publicado",
  REJECTED: "Não aprovado",
  ADMIN_REVIEW: "Aguarda revisão interna",
  ADMIN_REVIEW_REJECTED: "Devolvido ao editor",
  CLIENT_REVIEW: "Aguardando aprovação",
  CLIENT_APPROVED: "Aprovado pelo cliente",
  CLIENT_REJECTED: "Reprovado pelo cliente",
  AWAITING_DATE: "Definir data",
};

export const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800 border-yellow-200",
  APPROVED: "bg-green-100 text-green-800 border-green-200",
  SCHEDULED: "bg-blue-100 text-blue-800 border-blue-200",
  PUBLISHED: "bg-purple-100 text-purple-800 border-purple-200",
  REJECTED: "bg-red-100 text-red-800 border-red-200",
  ADMIN_REVIEW: "bg-blue-100 text-blue-800 border-blue-200",
  ADMIN_REVIEW_REJECTED: "bg-orange-100 text-orange-800 border-orange-200",
  CLIENT_REVIEW: "bg-violet-100 text-violet-800 border-violet-200",
  CLIENT_APPROVED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  CLIENT_REJECTED: "bg-red-100 text-red-800 border-red-200",
  AWAITING_DATE: "bg-amber-100 text-amber-800 border-amber-200",
};
