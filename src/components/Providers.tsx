"use client";

import { Suspense, useEffect } from "react";
import { I18nProvider, Toast, toast } from "@heroui/react";
import { flushOutbox } from "@/lib/outbox";
import { SessionReminders } from "./SessionReminders";
import { flushPendingDrafts } from "@/lib/reminders";
import { LiveRefresh } from "./LiveRefresh";

/** Renvoie les sessions saisies hors ligne dès que le réseau revient (US11). */
function OutboxSync() {
  useEffect(() => {
    const sync = async () => {
      await flushPendingDrafts();
      const sent = await flushOutbox();
      if (sent > 0) {
        toast.success(sent === 1 ? "Session hors ligne envoyée" : `${sent} sessions hors ligne envoyées`);
      }
    };
    void sync();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider locale="fr-FR">
      {children}
      <Toast.Provider placement="top" />
      <OutboxSync />
      <SessionReminders />
      <Suspense fallback={null}><LiveRefresh /></Suspense>
    </I18nProvider>
  );
}
