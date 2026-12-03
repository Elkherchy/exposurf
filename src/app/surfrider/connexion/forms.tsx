"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@heroui/react";
import { AlertCircle, Eye, EyeOff, Loader2, LockKeyhole, Mail, UserRound } from "lucide-react";

const wrap =
  "flex h-11 items-center gap-2.5 rounded-lg border border-d-line bg-d-card px-3 text-d-subtle transition-[border-color,box-shadow] focus-within:border-d-blue focus-within:ring-3 focus-within:ring-d-blue/15 has-[input[aria-invalid=true]]:border-[#c22f2f]";
const input = "h-full min-w-0 flex-1 bg-transparent text-[15px] text-d-ink outline-none placeholder:text-d-subtle";
const submit =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-d-blue px-4 text-[15px] font-medium text-white shadow-[0_1px_2px_#03257920] transition-colors hover:bg-[#3f5cc0] disabled:opacity-70";

function ErrorBox({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div
      id={id}
      role="alert"
      className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#f1c9c4] bg-[#fff1ef] px-3.5 py-3 text-sm text-[#8f2f29] dark:border-[#5a2a26] dark:bg-[#2c1614] dark:text-[#f19a92]"
    >
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function PasswordInput({
  id,
  name,
  value,
  onChange,
  autoComplete,
  placeholder,
  invalid,
  disabled,
  inputRef,
  describedBy,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  placeholder: string;
  invalid?: boolean;
  disabled?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);
  return (
    <>
      <div className={wrap}>
        <LockKeyhole aria-hidden="true" className="size-[18px] shrink-0" />
        <input
          ref={inputRef}
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          maxLength={128}
          placeholder={placeholder}
          required
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onKeyDown={(e) => setCaps(e.getModifierState("CapsLock"))}
          onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))}
          onBlur={() => setCaps(false)}
          className={input}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          aria-pressed={visible}
          disabled={disabled}
          className="-mr-1 flex size-8 items-center justify-center rounded-md text-d-subtle transition-colors hover:text-d-ink"
        >
          {visible ? <EyeOff aria-hidden="true" className="size-[18px]" /> : <Eye aria-hidden="true" className="size-[18px]" />}
        </button>
      </div>
      {caps && (
        <p role="status" className="mt-1.5 text-xs text-[#805c24] dark:text-[#e8c27a]">
          Le verrouillage des majuscules est activé.
        </p>
      )}
    </>
  );
}

export function LoginForm({
  next,
  initialError,
  demo,
  lockMinutes,
  maxFailures,
}: {
  next: string;
  initialError?: string;
  demo: { email: string; password: string } | null;
  lockMinutes: number;
  maxFailures: number;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);
  const [help, setHelp] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);

  async function submitForm(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Saisissez votre e-mail et votre mot de passe.");
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      const response = await fetch("/api/surfrider/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? "Connexion impossible.");
        setPassword("");
        passwordRef.current?.focus();
        setPending(false);
        return;
      }
      toast.success(`Bienvenue ${data.name}`);
      router.replace(data.next ?? next);
      router.refresh();
    } catch {
      setError("Pas de réseau : la connexion n’a pas pu aboutir. Réessayez dans un instant.");
      setPending(false);
    }
  }

  return (
    <>
      <h1 className="text-[1.5rem] leading-tight font-semibold tracking-[-0.01em] text-d-navy">Connexion</h1>
      <p className="mt-1.5 mb-6 text-sm text-d-muted">Espace réservé à l’équipe Surfrider.</p>

      {error && <ErrorBox id="login-error">{error}</ErrorBox>}

      <form
        method="post"
        action="/api/surfrider/login"
        onSubmit={submitForm}
        noValidate
        aria-describedby={error ? "login-error" : undefined}
        className="flex flex-col gap-4"
      >
        <input type="hidden" name="next" value={next} />
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-d-ink">
            Adresse e-mail
          </label>
          <div className={wrap}>
            <Mail aria-hidden="true" className="size-[18px] shrink-0" />
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              placeholder="prenom.nom@surfrider.eu"
              required
              autoFocus
              disabled={pending}
              aria-invalid={Boolean(error) || undefined}
              className={input}
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <label htmlFor="password" className="text-sm font-medium text-d-ink">
              Mot de passe
            </label>
            <button
              type="button"
              onClick={() => setHelp((v) => !v)}
              aria-expanded={help}
              className="text-xs font-medium text-d-blue hover:underline"
            >
              Mot de passe oublié ?
            </button>
          </div>
          <PasswordInput
            id="password"
            name="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            placeholder="Votre mot de passe"
            invalid={Boolean(error)}
            disabled={pending}
            inputRef={passwordRef}
          />
          {help && (
            <p role="status" className="mt-2 text-xs text-d-muted">
              Demandez à un administrateur de l’Espace Surfrider de recréer votre accès depuis la page Équipe.
            </p>
          )}
        </div>

        <button type="submit" disabled={pending} className={`${submit} mt-2`}>
          {pending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
          {pending ? "Connexion…" : "Se connecter"}
        </button>
        <p className="text-center text-xs text-d-subtle">
          Après {maxFailures} essais ratés, le compte est verrouillé {lockMinutes} minutes.
        </p>
      </form>

      {demo && (
        <div className="mt-6 rounded-lg border border-d-line bg-d-surface p-3.5 text-xs text-d-muted">
          <p className="font-medium text-d-ink">Compte de démonstration (Nuit de l’Info)</p>
          <p className="mt-1 font-mono break-all">
            {demo.email} / {demo.password}
          </p>
          <button
            type="button"
            onClick={() => {
              setEmail(demo.email);
              setPassword(demo.password);
              setError(undefined);
            }}
            className="mt-2 font-medium text-d-blue hover:underline"
          >
            Remplir les champs
          </button>
        </div>
      )}
    </>
  );
}

/** Premier lancement : création du compte administrateur (seulement si la base n'a aucun compte). */
export function SetupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submitForm(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) return setError("Les deux mots de passe ne correspondent pas.");
    if (password.length < 12) return setError("Le mot de passe doit contenir au moins 12 caractères.");
    setPending(true);
    setError(undefined);
    try {
      const response = await fetch("/api/surfrider/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.details?.[0]?.message ?? data.error ?? "Création impossible.");
        setPending(false);
        return;
      }
      toast.success("Compte administrateur créé");
      router.replace("/surfrider");
      router.refresh();
    } catch {
      setError("Pas de réseau : réessayez dans un instant.");
      setPending(false);
    }
  }

  return (
    <>
      <h1 className="text-[1.5rem] leading-tight font-semibold tracking-[-0.01em] text-d-navy">Activer l’Espace Surfrider</h1>
      <p className="mt-1.5 mb-6 text-sm text-d-muted">
        Aucun compte n’existe encore. Créez le compte administrateur : il pourra ensuite inviter l’équipe.
      </p>
      {error && <ErrorBox id="setup-error">{error}</ErrorBox>}
      <form onSubmit={submitForm} noValidate aria-describedby={error ? "setup-error" : undefined} className="flex flex-col gap-4">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-d-ink">
            Nom complet
          </label>
          <div className={wrap}>
            <UserRound aria-hidden="true" className="size-[18px] shrink-0" />
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required className={input} />
          </div>
        </div>
        <div>
          <label htmlFor="setup-email" className="mb-1.5 block text-sm font-medium text-d-ink">
            Adresse e-mail
          </label>
          <div className={wrap}>
            <Mail aria-hidden="true" className="size-[18px] shrink-0" />
            <input
              id="setup-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
              className={input}
            />
          </div>
        </div>
        <div>
          <label htmlFor="setup-password" className="mb-1.5 block text-sm font-medium text-d-ink">
            Mot de passe (12 caractères minimum)
          </label>
          <PasswordInput id="setup-password" name="password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="Choisissez un mot de passe" />
        </div>
        <div>
          <label htmlFor="setup-confirm" className="mb-1.5 block text-sm font-medium text-d-ink">
            Confirmer le mot de passe
          </label>
          <PasswordInput id="setup-confirm" name="confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Retapez-le" />
        </div>
        <button type="submit" disabled={pending} className={`${submit} mt-2`}>
          {pending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
          Créer le compte administrateur
        </button>
      </form>
    </>
  );
}
