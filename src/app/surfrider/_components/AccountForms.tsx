"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@heroui/react";
import { Loader2, RefreshCw, Trash2 } from "lucide-react";

const field =
  "h-10 w-full rounded-lg border border-d-line bg-d-card px-3 text-sm text-d-ink outline-none transition-[border-color,box-shadow] focus:border-d-blue focus:ring-3 focus:ring-d-blue/15";
const primary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-d-blue px-4 text-sm font-medium text-white transition-colors hover:bg-[#3f5cc0] disabled:opacity-60";

async function send(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.details?.[0]?.message ?? data.error ?? "Action impossible");
  return data;
}

/** Changer son mot de passe : POST /api/surfrider/mot-de-passe. */
export function PasswordChangeForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (next !== confirm) return setError("Les deux nouveaux mots de passe ne correspondent pas.");
    setPending(true);
    setError(undefined);
    try {
      await send("/api/surfrider/mot-de-passe", "POST", { current, next });
      toast.success("Mot de passe changé", { description: "Vos autres sessions ont été fermées." });
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Changement impossible");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 md:grid-cols-3 md:items-end">
      {[
        { id: "current", label: "Mot de passe actuel", value: current, set: setCurrent, auto: "current-password" },
        { id: "next", label: "Nouveau (12 caractères min.)", value: next, set: setNext, auto: "new-password" },
        { id: "confirm", label: "Confirmer le nouveau", value: confirm, set: setConfirm, auto: "new-password" },
      ].map((f) => (
        <label key={f.id} className="flex flex-col gap-1.5 text-sm font-medium text-d-ink">
          {f.label}
          <input
            type="password"
            value={f.value}
            onChange={(e) => f.set(e.target.value)}
            autoComplete={f.auto}
            maxLength={128}
            required
            className={field}
          />
        </label>
      ))}
      {error && (
        <p role="alert" className="text-sm text-[#a23b35] md:col-span-3 dark:text-[#f19a92]">
          {error}
        </p>
      )}
      <div className="md:col-span-3">
        <button type="submit" disabled={pending} className={primary}>
          {pending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
          Changer le mot de passe
        </button>
      </div>
    </form>
  );
}

function generatePassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(16));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("").replace(/(.{4})(?!$)/g, "$1-");
}

/** Ajouter un membre : POST /api/surfrider/equipe (administrateurs). */
export function AddMemberForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"analyste" | "admin">("analyste");
  const [password, setPassword] = useState(generatePassword);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(undefined);
    try {
      await send("/api/surfrider/equipe", "POST", { name, email, role, password });
      toast.success(`${name} a été ajouté·e`, { description: `Mot de passe provisoire : ${password}` });
      setName("");
      setEmail("");
      setRole("analyste");
      setPassword(generatePassword());
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ajout impossible");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 xl:items-end">
      <label className="flex flex-col gap-1.5 text-sm font-medium text-d-ink">
        Nom complet
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} className={field} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-d-ink">
        Adresse e-mail
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} className={field} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-d-ink">
        Rôle
        <select value={role} onChange={(e) => setRole(e.target.value as "analyste" | "admin")} className={field}>
          <option value="analyste">Analyste (lecture et exports)</option>
          <option value="admin">Administrateur (gère l’équipe)</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-d-ink">
        Mot de passe provisoire
        <span className="flex gap-2">
          <input value={password} onChange={(e) => setPassword(e.target.value)} required minLength={12} className={`${field} font-mono`} />
          <button
            type="button"
            onClick={() => setPassword(generatePassword())}
            aria-label="Générer un autre mot de passe"
            className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-d-line text-d-muted transition-colors hover:text-d-ink"
          >
            <RefreshCw aria-hidden="true" className="size-4" />
          </button>
        </span>
      </label>
      {error && (
        <p role="alert" className="text-sm text-[#a23b35] md:col-span-2 xl:col-span-4 dark:text-[#f19a92]">
          {error}
        </p>
      )}
      <div className="md:col-span-2 xl:col-span-4">
        <button type="submit" disabled={pending} className={primary}>
          {pending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
          Ajouter le membre
        </button>
        <span className="ml-3 text-xs text-d-muted">Transmettez le mot de passe provisoire en main propre ; il pourra le changer dans Mon compte.</span>
      </div>
    </form>
  );
}

/** Retirer un membre : DELETE /api/surfrider/equipe/:id, avec confirmation. */
export function RemoveMemberButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);

  async function remove() {
    setPending(true);
    try {
      await send(`/api/surfrider/equipe/${id}`, "DELETE");
      toast.success(`${name} a été retiré·e de l’équipe`);
      router.refresh();
    } catch (e) {
      toast.danger(e instanceof Error ? e.message : "Suppression impossible");
      setPending(false);
      setConfirming(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        aria-label={`Retirer ${name}`}
        className="inline-flex size-9 items-center justify-center rounded-full text-d-muted transition-colors hover:bg-[#fff1ef] hover:text-[#a23b35] dark:hover:bg-[#2c1614] dark:hover:text-[#f19a92]"
      >
        <Trash2 aria-hidden="true" className="size-4" />
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#a23b35] px-3 text-xs font-medium text-white disabled:opacity-60"
      >
        {pending && <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />}
        Retirer
      </button>
      <button type="button" onClick={() => setConfirming(false)} className="h-8 rounded-md px-2 text-xs text-d-muted hover:text-d-ink">
        Annuler
      </button>
    </span>
  );
}
