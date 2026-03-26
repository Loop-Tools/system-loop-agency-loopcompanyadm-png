export const STATUS_CONFIG = [
  { value: "PENDING",     label: "Pendente",       bg: "#C4C4C4", text: "#FFFFFF" },
  { value: "IN_PROGRESS", label: "Em Progresso",   bg: "#FDAB3D", text: "#FFFFFF" },
  { value: "IN_REVIEW",   label: "Em Revisão",     bg: "#E2445C", text: "#FFFFFF" },
  { value: "IN_APPROVAL", label: "Em Aprovação",   bg: "#e67efa", text: "#1a0d2c" },
  { value: "WAITING",     label: "A Aguardar",     bg: "#A25DDC", text: "#FFFFFF" },
  { value: "DONE",        label: "Feito",           bg: "#00C875", text: "#FFFFFF" },
  { value: "FINALIZADO",  label: "Finalizado",      bg: "#0086C0", text: "#FFFFFF" },
  { value: "BLOCKED",     label: "Bloqueado",       bg: "#E2445C", text: "#FFFFFF" },
] as const;

export type StatusValue = typeof STATUS_CONFIG[number]["value"];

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
  { key: "checkbox",    header: "",           width: "40px",              hideable: false },
  { key: "title",       header: "Elemento",   width: "minmax(250px,1fr)", hideable: false },
  { key: "comments",    header: "💬",         width: "50px",              hideable: true },
  { key: "person",      header: "Pessoa",     width: "120px",             hideable: true },
  { key: "date",        header: "Data",       width: "100px",             hideable: true },
  { key: "status",      header: "Status",     width: "130px",             hideable: true },
  { key: "reviewer",    header: "Revisor",    width: "120px",             hideable: true },
  { key: "content",     header: "Conteúdo",   width: "130px",             hideable: true },
  { key: "attachment",  header: "Anexo",      width: "110px",             hideable: true },
  { key: "updated",     header: "Atualizado", width: "120px",             hideable: true },
] as const;

export type ColumnKey = typeof COLUMN_DEFS[number]["key"];

// Build grid template from visible columns
export function buildBoardCols(hiddenCols: Set<string>): string {
  return COLUMN_DEFS.filter(c => !hiddenCols.has(c.key)).map(c => c.width).join(" ");
}

export function getVisibleHeaders(hiddenCols: Set<string>): string[] {
  return COLUMN_DEFS.filter(c => !hiddenCols.has(c.key)).map(c => c.header);
}

// Legacy exports for backwards compatibility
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
