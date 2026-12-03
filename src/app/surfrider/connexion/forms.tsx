"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Fingerprint, Loader2, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";

export async function authPost(url: string, data: unknown, token?: string) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(data), cache: "no-store" });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error ?? "Action impossible. Réessayez dans un instant.");
  return json;
}
export function SecretField({ value, onChange, id, label = "Mot de passe", auto = "current-password" }: { value: string; onChange: (v: string) => void; id: string; label?: string; auto?: string }) {
  const [visible, setVisible] = useState(false);
  return <div><label htmlFor={id}>{label}</label><div className="auth-field"><LockKeyhole aria-hidden="true" /><input id={id} name={id} value={value} onChange={(e) => onChange(e.target.value)} type={visible ? "text" : "password"} autoComplete={auto} maxLength={128} required /><button type="button" aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button></div></div>;
}
export function AuthMessage({ message, success = false }: { message?: string; success?: boolean }) {
  return message ? <p className={success ? "auth-success" : "auth-error"} role={success ? "status" : "alert"}>{message}</p> : null;
}
export function LoginForm({ next, initialError, demo }: { next: string; initialError?: string; demo: { email: string; password: string } | null }) {
  const router = useRouter(); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError); const [pending, setPending] = useState("");
  async function signIn(e: React.FormEvent) {
    e.preventDefault(); setError(undefined); setPending("password");
    try { const d = await authPost("/api/surfrider/login", { email, password, next }); router.replace(d.next); router.refresh(); }
    catch (e) { setError((e as Error).message); setPending(""); }
  }
  async function passkey() {
    setError(undefined); setPending("passkey");
    try {
      const webauthn = await import("@simplewebauthn/browser");
      if (!webauthn.browserSupportsWebAuthn()) throw new Error("Votre navigateur ne prend pas en charge les clés d’accès. Connectez-vous avec votre mot de passe.");
      const optionsJSON = await authPost("/api/surfrider/passkeys/options", {});
      const response = await webauthn.startAuthentication({ optionsJSON });
      const d = await authPost("/api/surfrider/passkeys/verify", { response, next }); router.replace(d.next); router.refresh();
    } catch (e) { setError((e as Error).name === "NotAllowedError" ? "La connexion par clé a été annulée. Vous pouvez réessayer ou utiliser votre mot de passe." : (e as Error).message); setPending(""); }
  }
  return <><span className="auth-eyebrow"><ShieldCheck size={14} aria-hidden="true" /> ESPACE SURFRIDER</span><h1>Bienvenue à bord.</h1><p className="auth-description">Retrouvez votre espace personnel.</p>
    <button onClick={passkey} disabled={Boolean(pending)} className="auth-passkey">{pending === "passkey" ? <Loader2 className="auth-loading" aria-hidden="true" /> : <Fingerprint aria-hidden="true" />}Se connecter avec une clé d’accès</button>
    <div className="auth-divider">ou avec votre e-mail</div><AuthMessage message={error} />
    <form className="auth-form" onSubmit={signIn} method="post" action="/api/surfrider/login"><input type="hidden" name="next" value={next} /><div><label htmlFor="email">Adresse e-mail</label><div className="auth-field"><Mail aria-hidden="true" /><input id="email" name="email" type="email" autoComplete="username webauthn" required maxLength={254} placeholder="vous@association.org" autoCapitalize="none" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} /></div></div>
    <SecretField id="password" value={password} onChange={setPassword} /><div className="auth-label-row"><span className="auth-hint">Votre accès reste personnel.</span><Link href="/recuperer" className="auth-text-link">Mot de passe oublié ?</Link></div>
    <button type="submit" disabled={Boolean(pending)} className="auth-primary">{pending === "password" && <Loader2 className="auth-loading" aria-hidden="true" />}Retrouver mon espace</button></form>
    <div className="auth-join"><span>Vous rejoignez l’équipe ?</span><Link href="/rejoindre">Demander un accès</Link></div>
    {demo && <div className="auth-success auth-demo"><strong>Démonstration locale</strong><button className="auth-text-link" aria-label="Utiliser le compte de démonstration" type="button" onClick={() => { setEmail(demo.email); setPassword(demo.password); }}>Utiliser le compte</button></div>}
  </>;
}
export function SetupForm({ requiresKey }: { requiresKey: boolean }) {
  const router = useRouter(); const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [setupKey, setSetupKey] = useState(""); const [pending, setPending] = useState(false); const [error, setError] = useState<string>();
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (password !== confirm) return setError("Les deux phrases secrètes ne correspondent pas.");
    setPending(true); setError(undefined);
    try { await authPost("/api/surfrider/setup", { name, email, password, setupKey }); router.replace("/surfrider/compte"); router.refresh(); }
    catch (e) { setError((e as Error).message); setPending(false); }
  }
  return <><span className="auth-eyebrow">LE PREMIER MEMBRE</span><h1>Ouvrons l’horizon.</h1><p className="auth-description">Créez le compte responsable de l’espace. Vous pourrez ensuite accueillir votre équipe.</p><AuthMessage message={error} /><form className="auth-form" onSubmit={submit}>
    <div><label htmlFor="setup-name">Votre nom</label><div className="auth-field"><UserRound aria-hidden="true" /><input id="setup-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required /></div></div>
    <div><label htmlFor="setup-email">Votre e-mail</label><div className="auth-field"><Mail aria-hidden="true" /><input id="setup-email" autoComplete="username" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} required /></div></div>
    <SecretField id="setup-password" value={password} onChange={setPassword} auto="new-password" label="Phrase secrète (15 caractères minimum)" /><SecretField id="setup-confirm" value={confirm} onChange={setConfirm} auto="new-password" label="Confirmer votre phrase secrète" />
    {requiresKey && <SecretField id="setup-key" value={setupKey} onChange={setSetupKey} auto="off" label="Clé d’installation fournie par le responsable" />}
    <button className="auth-primary" disabled={pending}>{pending && <Loader2 className="auth-loading" aria-hidden="true" />}Créer mon espace</button></form></>;
}
