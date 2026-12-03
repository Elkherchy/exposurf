"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Description, Label, Switch, toast } from "@heroui/react";

export function AccountSettings({ consentHealth, sessionCount }: { consentHealth: boolean; sessionCount: number }) {
  const router = useRouter();
  const [health, setHealth] = useState(consentHealth);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function toggleHealth(value: boolean) {
    setHealth(value);
    const response = await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consentHealth: value }),
    }).catch(() => null);
    if (!response?.ok) {
      setHealth(!value);
      toast.danger("Préférence non enregistrée");
      return;
    }
    toast.success(value ? "Suivi santé activé" : "Suivi santé désactivé");
    router.refresh();
  }

  async function deleteAccount() {
    setDeleting(true);
    const response = await fetch("/api/me", { method: "DELETE" }).catch(() => null);
    setDeleting(false);
    if (!response?.ok) {
      toast.danger("Suppression impossible pour le moment");
      return;
    }
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith("es_"))
      .forEach((key) => window.localStorage.removeItem(key));
    toast.success("Compte et données supprimés");
    router.push("/");
    router.refresh();
  }

  return (
    <div className="panel divide-y divide-line overflow-hidden">
      <div className="p-5">
        <Switch isSelected={health} onChange={toggleHealth} className="flex flex-row items-start gap-3">
          <Switch.Control className="mt-0.5 shrink-0">
            <Switch.Thumb />
          </Switch.Control>
          <Switch.Content className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <Label className="text-sm font-medium text-ink">Suivi santé à J+1 et J+3</Label>
            <Description className="text-sm leading-relaxed text-ink-muted">
              Donnée de santé partagée sans pseudo avec Surfrider. Vous pouvez l’arrêter à tout moment.
            </Description>
          </Switch.Content>
        </Switch>
      </div>

      <div className="p-5">
        <p className="text-sm font-medium text-ink">Supprimer mon compte</p>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          Efface votre profil et {sessionCount === 1 ? "votre session" : `vos ${sessionCount} sessions`}. Irréversible.
        </p>
        {!confirming ? (
          <Button
            variant="outline"
            className="mt-4 h-11 rounded-lg border-danger/40 px-4 font-medium text-danger hover:border-danger"
            onPress={() => setConfirming(true)}
          >
            Supprimer mes données
          </Button>
        ) : (
          <div role="alertdialog" aria-labelledby="delete-title" className="mt-4 rounded-lg border border-danger/30 bg-danger/[0.05] p-4">
            <p id="delete-title" className="text-sm font-medium text-ink">
              Confirmer la suppression définitive ?
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="danger" className="h-11 rounded-lg px-4 font-medium" isPending={deleting} onPress={deleteAccount}>
                Supprimer définitivement
              </Button>
              <Button variant="ghost" className="h-11 rounded-lg px-4 text-ink" onPress={() => setConfirming(false)}>
                Garder mon compte
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
