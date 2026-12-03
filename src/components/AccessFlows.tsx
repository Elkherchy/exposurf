"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clipboard, Loader2, Mail, ShieldCheck, UserRound, Waves } from "lucide-react";
import { AuthMessage, authPost, SecretField } from "@/app/surfrider/connexion/forms";
import { ACCESS_LABEL, type AccessStatus } from "@/lib/lifecycle-policy";
const when = (s?: string) => s ? new Date(s).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }) : "À préciser";
function useFragmentSecret() {
  const [token, setToken] = useState(""); const [ready, setReady] = useState(false);
  useEffect(() => { const hash = window.location.hash.slice(1); setToken(/^[A-Za-z0-9_-]{43}$/.test(hash) ? hash : ""); setReady(true); if (hash) window.history.replaceState(null, "", window.location.pathname); }, []);
  return { token, ready };
}
export function AccessRequestForm() {
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [antenna, setAntenna] = useState(""); const [error, setError] = useState<string>(); const [pending, setPending] = useState(false); const [link, setLink] = useState(""); const [copied, setCopied] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(undefined); setPending(true); const form = new FormData(e.currentTarget);
    try { const d = await authPost("/api/acces/request", { name, email, antenna, website: form.get("website") ?? "", locale: "fr", timeZone: "Europe/Paris" }); setLink(`${window.location.origin}/suivi#${d.token}`); }
    catch (e) { setError((e as Error).message); } finally { setPending(false); }
  }
  if (link) return <><span className="auth-eyebrow"><Check size={14} aria-hidden="true" /> DEMANDE TRANSMISE</span><h1>Le début d’une belle vague.</h1><p className="auth-description">L’équipe examinera votre demande. Si vous avez déjà un compte ou un dossier, contactez-la pour retrouver votre accès.</p><p className="auth-hint">Conservez votre lien personnel de suivi. Il ne sera plus visible après fermeture de cette page.</p><button className="auth-passkey" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); } catch { setError("La copie n’est pas disponible. Ouvrez le lien de suivi puis conservez-le."); } }}><Clipboard aria-hidden="true" />{copied ? "Lien copié" : "Copier mon lien de suivi"}</button><Link className="auth-primary" href={link} style={{ marginTop: 12 }}>Suivre ma demande</Link><AuthMessage message={error} /><p className="auth-hint">Ce lien donne accès au statut du dossier. Partagez-le uniquement avec une personne de confiance.</p></>;
  return <><span className="auth-eyebrow"><Waves size={14} aria-hidden="true" /> REJOINDRE L’ÉQUIPAGE</span><h1>Votre place est ici.</h1><p className="auth-description">Rejoignez les personnes qui veillent sur l’eau. Votre équipe validera votre accès à l’Espace Surfrider.</p><AuthMessage message={error} /><form className="auth-form" onSubmit={submit}>
    <div><label htmlFor="join-name">Votre nom</label><div className="auth-field"><UserRound aria-hidden="true" /><input id="join-name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} placeholder="Prénom et nom" /></div></div>
    <div><label htmlFor="join-email">Votre e-mail</label><div className="auth-field"><Mail aria-hidden="true" /><input id="join-email" autoComplete="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} placeholder="vous@association.org" /></div></div>
    <div><label htmlFor="join-antenna">Votre antenne ou association</label><div className="auth-field"><Waves aria-hidden="true" /><input id="join-antenna" value={antenna} onChange={(e) => setAntenna(e.target.value)} required minLength={2} maxLength={80} placeholder="Par exemple : antenne Côte basque" /></div></div>
    <div className="auth-honey" aria-hidden="true"><label htmlFor="website">Ne pas remplir</label><input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
    <p className="auth-hint">Ces informations servent à gérer votre demande d’accès. N’indiquez aucune donnée de santé. <Link href="/confidentialite" className="auth-text-link">Comprendre l’utilisation de vos données</Link>.</p>
    <button className="auth-primary" disabled={pending}>{pending && <Loader2 className="auth-loading" aria-hidden="true" />}Envoyer ma demande</button></form><div className="auth-join"><span>Déjà dans l’équipe ?</span><Link href="/surfrider/connexion">Se connecter</Link></div></>;
}
interface Tracking { status: AccessStatus; version: number; antenna: string; dueAt?: string; reviewAt?: string; note?: string; nextAction: string; events: { at: string; type: string; note?: string }[] }
export function AccessTracking() {
  const { token, ready } = useFragmentSecret(); const [data, setData] = useState<Tracking>(); const [error, setError] = useState<string>(); const [announcement, setAnnouncement] = useState(""); const version = useRef(-1); const [note, setNote] = useState(""); const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!token) return; let stopped = false; let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      if (document.visibilityState === "visible") {
        try { const next = await authPost("/api/acces/track", {}, token) as Tracking; if (stopped) return; setData(next); setError(undefined); if (next.version !== version.current) { version.current = next.version; setAnnouncement(`${ACCESS_LABEL[next.status]}. ${next.note ?? ""}`); } }
        catch (e) { if (!stopped) setError((e as Error).message); }
      }
      if (!stopped) timer = setTimeout(refresh, 5000);
    }
    void refresh(); return () => { stopped = true; clearTimeout(timer); };
  }, [token]);
  async function reply(e: React.FormEvent) { e.preventDefault(); setPending(true); try { await authPost("/api/acces/reply", { note }, token); setNote(""); const next = await authPost("/api/acces/track", {}, token); setData(next); } catch (e) { setError((e as Error).message); } finally { setPending(false); } }
  return <><span className="auth-eyebrow">VOTRE DEMANDE, EN DIRECT</span><h1>Gardons le cap.</h1><p className="auth-description">Une étape à la fois, avec votre équipe.</p><p role="status" className="sr-only" aria-live="polite">{announcement}</p><AuthMessage message={error ?? (ready && !token ? "Ouvrez le lien personnel reçu lors de votre demande. Son code ne figure pas dans l’historique de navigation." : undefined)} />
    {data ? <><div className="auth-success"><strong>{ACCESS_LABEL[data.status]}</strong><p>{data.nextAction}</p>{data.note && <p style={{ marginTop: 8 }}>{data.note}</p>}</div><p className="auth-hint">Antenne : {data.antenna}<br />{data.status === "paused" ? "Réexamen" : "Prochaine échéance"} : {when(data.reviewAt ?? data.dueAt)} · heure de votre appareil.</p>
    <ol className="auth-timeline">{data.events.map((ev, i) => <li key={`${ev.at}-${i}`} aria-current={i === data.events.length - 1 ? "step" : undefined}><time dateTime={ev.at}>{when(ev.at)}</time><strong>{ev.type}</strong>{ev.note && <p>{ev.note}</p>}</li>)}</ol>
    {data.status === "waiting" && <form className="auth-form" onSubmit={reply}><div><label htmlFor="reply">Votre réponse (sans donnée de santé)</label><textarea id="reply" required minLength={5} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></div><button className="auth-primary" disabled={pending}>Transmettre ma réponse</button></form>}
    {data.status === "active" && <Link href="/surfrider/connexion" className="auth-primary">Ouvrir mon espace</Link>}
    <p className="auth-hint">Actualisation toutes les 5 secondes lorsque cet onglet est visible.</p></> : token && !error ? <p role="status">Chargement du dossier…</p> : null}</>;
}
export function AccessActivation({ reset = false }: { reset?: boolean }) {
  const { token, ready } = useFragmentSecret(); const router = useRouter(); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [charter, setCharter] = useState(false); const [error, setError] = useState<string>(); const [pending, setPending] = useState(false);
  async function submit(e: React.FormEvent) { e.preventDefault(); if (password !== confirm) return setError("Les deux phrases secrètes ne correspondent pas."); setPending(true); setError(undefined); try { const d = await authPost(`/api/acces/${reset ? "reset" : "activate"}`, { token, password, ...(!reset ? { charter } : {}) }); router.replace(d.next); router.refresh(); } catch (e) { setError((e as Error).message); setPending(false); } }
  return <><span className="auth-eyebrow"><ShieldCheck size={14} aria-hidden="true" /> {reset ? "RÉCUPÉRATION" : "INVITATION PERSONNELLE"}</span><h1>{reset ? "Un nouveau départ." : "Prenez votre place."}</h1><p className="auth-description">{reset ? "Choisissez une nouvelle phrase secrète. Les anciennes sessions seront fermées." : "Votre équipe a validé votre accès. Une phrase secrète, et vous voilà à bord."}</p><AuthMessage message={error ?? (ready && !token ? "Ouvrez votre lien personnel complet. S’il a expiré, demandez à votre équipe une nouvelle invitation." : undefined)} />
  <form className="auth-form" onSubmit={submit}><SecretField id="activation-password" auto="new-password" label="Phrase secrète (15 caractères minimum)" value={password} onChange={setPassword} /><small className="auth-hint">Quelques mots qui vous ressemblent, faciles à retenir. Le collage et les gestionnaires de mots de passe sont acceptés.</small><SecretField id="activation-confirm" auto="new-password" label="Confirmer la phrase secrète" value={confirm} onChange={setConfirm} />
    {!reset && <label className="auth-check"><input type="checkbox" checked={charter} onChange={(e) => setCharter(e.target.checked)} required /><span>Je m’engage à garder mon accès personnel et à consulter les observations uniquement pour ma mission. J’ai lu la <Link href="/confidentialite" className="auth-text-link">politique de confidentialité</Link>.</span></label>}
    <button className="auth-primary" disabled={pending || !token}>{pending && <Loader2 className="auth-loading" aria-hidden="true" />}{reset ? "Enregistrer et me connecter" : "Activer mon espace"}</button></form></>;
}
export function RecoveryForm() {
  const [hasToken, setHasToken] = useState<boolean>();
  useEffect(() => { setHasToken(Boolean(window.location.hash)); }, []);
  if (hasToken === undefined) return <p role="status">Préparation…</p>;
  return hasToken ? <AccessActivation reset /> : <RecoveryRequest />;
}
function RecoveryRequest() {
  const [email, setEmail] = useState(""); const [error, setError] = useState<string>(); const [message, setMessage] = useState<string>(); const [pending, setPending] = useState(false);
  async function submit(e: React.FormEvent) { e.preventDefault(); setPending(true); setError(undefined); try { const d = await authPost("/api/acces/recover", { email }); setMessage(d.message); } catch (e) { setError((e as Error).message); } finally { setPending(false); } }
  return <><span className="auth-eyebrow">RETROUVER VOTRE ESPACE</span><h1>Reprenons le fil.</h1><p className="auth-description">Recevez un lien personnel pour choisir une nouvelle phrase secrète.</p><AuthMessage message={error} /><AuthMessage message={message} success /><form className="auth-form" onSubmit={submit}><div><label htmlFor="recovery-email">Votre e-mail</label><div className="auth-field"><Mail aria-hidden="true" /><input id="recovery-email" type="email" autoComplete="email" maxLength={254} required value={email} onChange={(e) => setEmail(e.target.value)} /></div></div><button className="auth-primary" disabled={pending}>{pending && <Loader2 className="auth-loading" aria-hidden="true" />}Recevoir mon lien</button></form><div className="auth-join"><span>Vous avez une clé d’accès ?</span><Link href="/surfrider/connexion">Se connecter</Link></div></>;
}
