"use client";
import { useEffect, useRef, useCallback } from "react";
import type { SSEEventType } from "@/lib/sse";

type SSEHandler = (data: Record<string, unknown>) => void;

/**
 * Subscribe to real-time Server-Sent Events.
 * Automatically reconnects on disconnect.
 *
 * Usage:
 *   useSSE({
 *     "content-updated": (data) => { ... },
 *     "task-updated": (data) => { ... },
 *   });
 */
export function useSSE(handlers: Partial<Record<SSEEventType, SSEHandler>>) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    let es: EventSource | null = null;
    let retryTimeout: ReturnType<typeof setTimeout>;
    let retryDelay = 1000;
    let unmounted = false;

    function connect() {
      if (unmounted) return;

      es = new EventSource("/api/sse");

      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const type = data.type as SSEEventType;
          if (type && handlersRef.current[type]) {
            handlersRef.current[type]!(data);
          }
        } catch {}
      };

      es.onopen = () => {
        retryDelay = 1000; // Reset backoff on successful connection
      };

      es.onerror = () => {
        es?.close();
        es = null;
        if (!unmounted) {
          // Reconnect with exponential backoff (max 30s)
          retryTimeout = setTimeout(connect, retryDelay);
          retryDelay = Math.min(retryDelay * 2, 30000);
        }
      };
    }

    connect();

    return () => {
      unmounted = true;
      clearTimeout(retryTimeout);
      es?.close();
    };
  }, []); // Stable — handlers are accessed via ref
}
