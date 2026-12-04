"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, RotateCw } from "lucide-react";
import "./VestiaireWebView.css";

const CHALLENGES = {
  vestiaire: { url: "https://vestiaire.siraj-ai.com/", name: "Vestiaire", description: "Le bon équipement pour votre prochaine session.", frameTitle: "Vestiaire — équipement et fiches produit Caméléon" },
  "casse-site": { url: "https://casse-site.vercel.app/", name: "Casse-site", description: "Le spot est pollué. À vous de le nettoyer, déchet par déchet.", frameTitle: "Casse-site — nettoyer le spot" },
  "info-ou-intox": { url: "https://info-ou-intox.vercel.app/", name: "Info ou Intox", description: "À vous de démêler le vrai du faux.", frameTitle: "Info ou Intox — le défi" },
} as const;

export function ChallengeWebView({ challenge }: { challenge: keyof typeof CHALLENGES }) {
  const { url, name, description, frameTitle } = CHALLENGES[challenge];
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [version, setVersion] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);

  // Next.js conserve les pages avec Activity : arrêter aussi le document externe caché.
  useLayoutEffect(() => {
    const element = frame.current;
    if (element && !element.hasAttribute("src")) element.src = url;
    return () => {
      element?.removeAttribute("src");
      setLoaded(false);
      setSlow(false);
    };
  }, [version, url]);

  useEffect(() => {
    if (loaded) return;
    const timeout = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(timeout);
  }, [loaded, version]);

  const reload = () => {
    setLoaded(false);
    setSlow(false);
    setVersion((current) => current + 1);
  };

  return (
    <main id="main-content" className="vestiaire-main" tabIndex={-1}>
      <div className="vestiaire-toolbar">
        <Link href="/" className="vestiaire-back"><ArrowLeft aria-hidden="true" /><span>Les spots</span></Link>
        <div className="vestiaire-heading"><h1>{name}</h1><p>{description}</p></div>
        <div className="vestiaire-actions">
          <button type="button" onClick={reload} className="vestiaire-reload" aria-label={`Recharger ${name}`} title={`Recharger ${name}`}><RotateCw aria-hidden="true" /></button>
          <a href={url} target="_blank" rel="noopener noreferrer" className="vestiaire-external" aria-label={`Ouvrir ${name} dans un nouvel onglet`}><span>Site complet</span><ArrowUpRight aria-hidden="true" /></a>
        </div>
      </div>
      <div className="vestiaire-frame-container">
        {!loaded && <div className="vestiaire-loading" role="status"><span className="vestiaire-loader" aria-hidden="true" /><p>{slow ? "Le chargement prend un peu de temps." : `Ouverture de ${name}…`}</p>{slow && <a href={url} target="_blank" rel="noopener noreferrer">Ouvrir {name} directement<ArrowUpRight aria-hidden="true" /></a>}</div>}
        <iframe
          ref={frame}
          key={version}
          src={url}
          title={frameTitle}
          className="vestiaire-frame"
          loading="eager"
          allow={challenge === "vestiaire" ? undefined : "autoplay; fullscreen"}
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
          onLoad={(event) => { if (event.currentTarget.getAttribute("src") === url) setLoaded(true); }}
        />
      </div>
    </main>
  );
}

export function VestiaireWebView() { return <ChallengeWebView challenge="vestiaire" />; }
