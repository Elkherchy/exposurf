"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@heroui/react";
import { Eye, EyeOff, Loader2, LogOut } from "lucide-react";

const secondary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-d-line bg-d-card px-4 text-sm font-medium text-d-ink transition-colors hover:border-d-subtle disabled:opacity-60";

/** Afficher / masquer les données de démo : POST /api/surfrider/demo, valable sur toutes les pages. */
export function DemoToggle({ includeDemo, variant = "button" }: { includeDemo: boolean; variant?: "button" | "link" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    try {
      const response = await fetch("/api/surfrider/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includeDemo: !includeDemo }),
      });
      if (!response.ok) throw new Error((await response.json()).error);
      toast.success(includeDemo ? "Données de démonstration masquées" : "Données de démonstration affichées");
      router.refresh();
    } catch (error) {
      toast.danger(error instanceof Error && error.message ? error.message : "Préférence non enregistrée");
    } finally {
      setBusy(false);
    }
  }

  const Icon = busy ? Loader2 : includeDemo ? EyeOff : Eye;
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={!includeDemo}
      className={variant === "link" ? "inline-flex items-center gap-1.5 font-medium underline underline-offset-4 disabled:opacity-60" : secondary}
    >
      <Icon aria-hidden="true" className={`size-4 ${busy ? "animate-spin" : ""}`} />
      {includeDemo ? "Masquer la démo" : "Afficher la démo"}
    </button>
  );
}

/** Déconnexion : POST /api/surfrider/logout puis retour à l'écran de connexion. */
export function LogoutButton({ className, iconOnly = false }: { className: string; iconOnly?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      const response = await fetch("/api/surfrider/logout", { method: "POST", headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error();
      toast.success("Déconnecté de l’Espace Surfrider");
      router.replace("/surfrider/connexion");
      router.refresh();
    } catch {
      toast.danger("Déconnexion impossible pour le moment");
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={logout} disabled={busy} className={className} aria-label={iconOnly ? "Déconnexion" : undefined} title={iconOnly ? "Déconnexion" : undefined}>
      {busy ? (
        <Loader2 aria-hidden="true" className="size-[18px] animate-spin text-d-subtle" />
      ) : (
        <LogOut aria-hidden="true" className="size-[18px] text-d-subtle" />
      )}
      {!iconOnly && "Déconnexion"}
    </button>
  );
}
