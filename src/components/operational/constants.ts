import type { StatusConfig } from "./types";

/** Fallback used when statuses haven't been loaded yet */
export const FALLBACK_STATUSES: StatusConfig[] = [
  { id: "", value: "PENDING",     label: "Pendente",     bg: "#C4C4C4", text: "#FFFFFF", sortOrder: 0 },
  { id: "", value: "IN_PROGRESS", label: "Em Progresso", bg: "#FDAB3D", text: "#FFFFFF", sortOrder: 1 },
  { id: "", value: "IN_REVIEW",   label: "Em Revisão",   bg: "#E2445C", text: "#FFFFFF", sortOrder: 2 },
  { id: "", value: "IN_APPROVAL", label: "Em Aprovação", bg: "#e67efa", text: "#1a0d2c", sortOrder: 3 },
  { id: "", value: "WAITING",     label: "A Aguardar",   bg: "#A25DDC", text: "#FFFFFF", sortOrder: 4 },
  { id: "", value: "DONE",        label: "Feito",        bg: "#00C875", text: "#FFFFFF", sortOrder: 5 },
  { id: "", value: "FINALIZADO",  label: "Finalizado",   bg: "#0086C0", text: "#FFFFFF", sortOrder: 6 },
  { id: "", value: "BLOCKED",     label: "Bloqueado",    bg: "#E2445C", text: "#FFFFFF", sortOrder: 7 },
];

/** @deprecated Use dynamic statuses from API instead */
export const STATUS_CONFIG = FALLBACK_STATUSES;

export const GROUP_COLORS = [
  "#579BFC", "#A25DDC", "#CAB641",
  "#FDAB3D", "#E2445C", "#00C875",
  "#0086C0", "#FF158A", "#FF5AC4",
  "#BB3354", "#225091", "#037F4C",
] as const;

export const AVATAR_COLORS = [
  "#7B68EE", "#FF7EB3", "#4ECDC4", "#FFA07A",
  "#87CEEB", "#98D8C8", "#F7DC6F", "#BB8FCE",
] as const;

export const DEFAULT_GROUP_NAMES = [
  "Planejamento",
  "Captação",
  "Edição de Vídeo",
  "Design Gráfico",
];

// Column definitions for the board
export const COLUMN_DEFS = [
  { key: "checkbox",   header: "",           width: "40px",              hideable: false },
  { key: "title",      header: "Elemento",   width: "minmax(250px,1fr)", hideable: false },
  { key: "comments",   header: "💬",         width: "50px",              hideable: true },
  { key: "person",     header: "Pessoa",     width: "120px",             hideable: true },
  { key: "date",       header: "Data",       width: "100px",             hideable: true },
  { key: "status",     header: "Status",     width: "130px",             hideable: true },
  { key: "reviewer",   header: "Revisor",    width: "120px",             hideable: true },
  { key: "content",    header: "Conteúdo",   width: "130px",             hideable: true },
  { key: "attachment", header: "Anexo",      width: "110px",             hideable: true },
  { key: "link",       header: "Link",       width: "110px",             hideable: true },
  { key: "updated",    header: "Atualizado", width: "120px",             hideable: true },
] as const;

export function buildBoardCols(hidden: Set<string>): string {
  return COLUMN_DEFS.filter(c => !hidden.has(c.key)).map(c => c.width).join(" ");
}

export function getVisibleHeaders(hidden: Set<string>): string[] {
  return COLUMN_DEFS.filter(c => !hidden.has(c.key)).map(c => c.header);
}

// Legacy — used by components that don't support hiddenCols yet
export const BOARD_COLS = COLUMN_DEFS.map(c => c.width).join(" ");
export const COL_HEADERS = COLUMN_DEFS.map(c => c.header);

export const COLOR = {
  primaryText: "#323338",
  secondaryText: "#676879",
  placeholder: "#C5C7D0",
  blue: "#0073EA",
  blueHover: "#0060B9",
  surface: "#FFFFFF",
  boardBg: "#F6F7FB",
  border: "#E6E9EF",
  rowHover: "#F5F6F8",
  rowSelected: "#E5F4FF",
  danger: "#D83A52",
  success: "#258750",
  subtleBg: "#FAFBFC",
} as const;
