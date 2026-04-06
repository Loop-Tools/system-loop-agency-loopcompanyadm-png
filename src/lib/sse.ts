// Server-Sent Events broadcaster — in-memory pub/sub for real-time updates
// Each connected client subscribes by tenantId; events are scoped per tenant.

export type SSEEventType =
  | "content-updated"
  | "task-updated"
  | "task-deleted"
  | "content-comment"
  | "task-comment"
  | "notification";

export interface SSEEvent {
  type: SSEEventType;
  tenantId: string;
  payload: Record<string, unknown>;
}

type Listener = (event: SSEEvent) => void;

class SSEBroadcaster {
  private listeners = new Map<string, Set<Listener>>(); // tenantId → listeners

  subscribe(tenantId: string, listener: Listener): () => void {
    if (!this.listeners.has(tenantId)) {
      this.listeners.set(tenantId, new Set());
    }
    this.listeners.get(tenantId)!.add(listener);

    // Return unsubscribe function
    return () => {
      const set = this.listeners.get(tenantId);
      if (set) {
        set.delete(listener);
        if (set.size === 0) this.listeners.delete(tenantId);
      }
    };
  }

  emit(event: SSEEvent) {
    const set = this.listeners.get(event.tenantId);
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
export function emitSSE(tenantId: string, type: SSEEventType, payload: Record<string, unknown>) {
  broadcaster.emit({ type, tenantId, payload });
}
