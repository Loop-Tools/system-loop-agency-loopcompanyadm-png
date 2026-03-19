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

// Grid columns: checkbox | name | comentários | pessoa | data | status | revisor | conteúdo | anexo | atualizado
export const BOARD_COLS = "40px minmax(250px,1fr) 50px 120px 100px 130px 120px 130px 110px 120px";
export const COL_HEADERS = [
  "", "Elemento", "💬", "Pessoa", "Data", "Status", "Revisor", "Conteúdo", "Anexo", "Atualizado",
];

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
