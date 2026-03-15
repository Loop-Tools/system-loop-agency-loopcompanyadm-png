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
};

export const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800 border-yellow-200",
  APPROVED: "bg-green-100 text-green-800 border-green-200",
  SCHEDULED: "bg-blue-100 text-blue-800 border-blue-200",
  PUBLISHED: "bg-purple-100 text-purple-800 border-purple-200",
  REJECTED: "bg-red-100 text-red-800 border-red-200",
};
