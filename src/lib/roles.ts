/** Roles com acesso de nível Admin (podem gerir clientes, conteúdos, tarefas, etc.) */
export function isAdminLevel(role: string): boolean {
  return role === "ADMIN" || role === "DIRECTOR";
}

/** Roles que pertencem à equipa interna */
export function isInternalRole(role: string): boolean {
  return role === "ADMIN" || role === "DIRECTOR" || role === "COLLABORATOR" || role === "COMERCIAL";
}

/** Apenas ADMIN tem acesso a configurações internas (alterar passwords, eliminar utilizadores) */
export function isAdminOnly(role: string): boolean {
  return role === "ADMIN";
}

/** Roles com acesso ao CRM / aba Comercial */
export function hasCrmAccess(role: string): boolean {
  return role === "ADMIN" || role === "DIRECTOR" || role === "COMERCIAL";
}

/**
 * Roles que podem ser atribuídas a tarefas (collaborator/reviewer/assignee).
 * COMERCIAL é colaborador interno mas NÃO entra em pickers de tarefas.
 */
export const TASK_ASSIGNABLE_ROLES = ["ADMIN", "DIRECTOR", "COLLABORATOR"] as const;

/** Roles permitidas ao criar um membro de equipa */
export const INTERNAL_ROLES = ["ADMIN", "DIRECTOR", "COLLABORATOR", "COMERCIAL"] as const;
export type InternalRole = typeof INTERNAL_ROLES[number];

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  DIRECTOR: "Director",
  COLLABORATOR: "Colaborador",
  COMERCIAL: "Comercial",
  CLIENT: "Cliente",
};
