/** Roles com acesso de nível Admin (podem gerir clientes, conteúdos, tarefas, etc.) */
export function isAdminLevel(role: string): boolean {
  return role === "ADMIN" || role === "DIRECTOR";
}

/** Roles que pertencem à equipa interna */
export function isInternalRole(role: string): boolean {
  return role === "ADMIN" || role === "DIRECTOR" || role === "COLLABORATOR";
}

/** Apenas ADMIN tem acesso a configurações internas (alterar passwords, eliminar utilizadores) */
export function isAdminOnly(role: string): boolean {
  return role === "ADMIN";
}

/** Roles permitidas ao criar um membro de equipa */
export const INTERNAL_ROLES = ["ADMIN", "DIRECTOR", "COLLABORATOR"] as const;
export type InternalRole = typeof INTERNAL_ROLES[number];

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  DIRECTOR: "Director",
  COLLABORATOR: "Colaborador",
  CLIENT: "Cliente",
};
