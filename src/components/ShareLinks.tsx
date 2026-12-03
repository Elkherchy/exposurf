"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Link2, Share2 } from "lucide-react";

const noop = () => () => {};

/**
 * Partage par simples liens : aucun script de réseau social n'est chargé, rien n'est envoyé avant le clic.
 * Sur téléphone, le bouton « Partager » ouvre la feuille de partage du système.
 */
export function ShareLinks({ path, text }: { path: string; text: string }) {
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const canShare = useSyncExternalStore(noop, () => typeof navigator.share === "function", () => false);
  const [copied, setCopied] = useState(false);
  const url = `${origin}${path}`;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);
  const links = [
    { label: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: "X", href: `https://x.com/intent/post?text=${t}&url=${u}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
  ];
  const pill =
    "inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-3.5 text-sm font-medium text-ink transition-colors hover:border-ink/45";
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Partager">
      {canShare && (
        <button type="button" className={pill} onClick={() => navigator.share({ title: "ExpoSurf", text, url }).catch(() => {})}>
          <Share2 aria-hidden="true" className="size-4" />
          Partager
        </button>
      )}
      {links.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={pill}>
          {l.label}
          <span className="sr-only"> (nouvel onglet)</span>
        </a>
      ))}
      <button
        type="button"
        className={pill}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          } catch {
            /* presse-papiers refusé : le lien reste visible dans la barre d'adresse */
          }
        }}
      >
        {copied ? <Check aria-hidden="true" className="size-4" /> : <Link2 aria-hidden="true" className="size-4" />}
        {copied ? "Lien copié" : "Copier le lien"}
      </button>
    </div>
  );
}
