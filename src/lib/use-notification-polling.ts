"use client";

import { useEffect, useRef, useCallback } from "react";

interface Notification {
  id: string;
  title: string;
  message: string;
  trigger_time: string;
}

/**
 * Polls /api/notifications every `intervalMs` milliseconds.
 * When due notifications arrive, fires the browser Notification API
 * and marks them as sent via POST /api/notifications/mark-sent.
 *
 * Requires the user to have granted notification permission.
 */
export function useNotificationPolling(intervalMs = 60_000) {
  const permissionRef = useRef<NotificationPermission>("default");
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const requestPermission = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "granted") {
      permissionRef.current = "granted";
      return;
    }
    if (Notification.permission !== "denied") {
      const result = await Notification.requestPermission();
      permissionRef.current = result;
    }
  }, []);

  const poll = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;

      const { notifications }: { notifications: Notification[] } = await res.json();
      if (!notifications || notifications.length === 0) return;

      const ids: string[] = [];

      for (const notif of notifications) {
        ids.push(notif.id);

        if (permissionRef.current === "granted") {
          new window.Notification(notif.title, {
            body: notif.message,
            icon: "/favicon.ico",
            tag: notif.id, // prevents duplicate toasts for same notification
          });
        }
      }

      // Mark as sent so they don't re-fire
      if (ids.length > 0) {
        await fetch("/api/notifications/mark-sent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids }),
        });
      }
    } catch {
      // Silently ignore polling errors — non-critical
    }
  }, []);

  useEffect(() => {
    requestPermission();
    // Initial poll immediately, then on interval
    poll();
    pollingRef.current = setInterval(poll, intervalMs);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [poll, requestPermission, intervalMs]);
}
