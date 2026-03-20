/**
 * Feature flags — controla quais utilizadores vêem o redesign V2.
 * Para ativar o redesign para um utilizador, adicionar o seu email à lista.
 * Para lançar para todos: mover a lógica para retornar sempre `true`.
 */
export const REDESIGN_EMAILS: string[] = [
  "designpreview@looptools.io",
];

export function isRedesign(email?: string | null): boolean {
  return !!email && REDESIGN_EMAILS.includes(email.toLowerCase());
}
