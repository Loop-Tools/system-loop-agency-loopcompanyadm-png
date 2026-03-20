// Simple event-based toast — works from any client component without React context
export type ToastType = "success" | "error" | "info";

export function showToast(message: string, type: ToastType = "info") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("loop:toast", { detail: { message, type } })
  );
}
