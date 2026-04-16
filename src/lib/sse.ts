// Server-Sent Events broadcaster — in-memory pub/sub for real-time updates
// Each connected client subscribes by organizationId; events are scoped per tenant.

export type SSEEventType =
  | "content-updated"
  | "task-updated"
  | "task-deleted"
  | "content-comment"
  | "task-comment"
  | "notification";

export interface SSEEvent {
  type: SSEEventType;
  organizationId: string;
  payload: Record<string, unknown>;
}

type Listener = (event: SSEEvent) => void;

class SSEBroadcaster {
  private listeners = new Map<string, Set<Listener>>(); // organizationId → listeners

  subscribe(organizationId: string, listener: Listener): () => void {
    if (!this.listeners.has(organizationId)) {
      this.listeners.set(organizationId, new Set());
    }
    this.listeners.get(organizationId)!.add(listener);

    // Return unsubscribe function
    return () => {
      const set = this.listeners.get(organizationId);
      if (set) {
        set.delete(listener);
        if (set.size === 0) this.listeners.delete(organizationId);
      }
    };
  }

  emit(event: SSEEvent) {
    const set = this.listeners.get(event.organizationId);
    if (!set) return;
    set.forEach((listener) => {
      try { listener(event); } catch {}
    });
  }

  get connectionCount(): number {
    let count = 0;
    this.listeners.forEach((set) => { count += set.size; });
    return count;
  }
}

// Singleton — survives across requests in the same server process
const globalForSSE = globalThis as unknown as { __sse?: SSEBroadcaster };
export const broadcaster = globalForSSE.__sse ??= new SSEBroadcaster();

// Helper to emit from API routes
export function emitSSE(organizationId: string, type: SSEEventType, payload: Record<string, unknown>) {
  broadcaster.emit({ type, organizationId, payload });
}
