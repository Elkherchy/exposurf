"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, RotateCw } from "lucide-react";
import "./VestiaireWebView.css";

const VESTIAIRE_URL = "https://vestiaire.siraj-ai.com/";

export function VestiaireWebView() {
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [version, setVersion] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);

  // Next.js conserve les pages avec Activity : arrêter aussi le document externe caché.
  useLayoutEffect(() => {
    const element = frame.current;
    if (element && !element.hasAttribute("src")) element.src = VESTIAIRE_URL;
    return () => {
      element?.removeAttribute("src");
      setLoaded(false);
      setSlow(false);
    };
  }, [version]);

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
        <div className="vestiaire-heading"><h1>Vestiaire</h1><p>Le bon équipement pour votre prochaine session.</p></div>
        <div className="vestiaire-actions">
          <button type="button" onClick={reload} className="vestiaire-reload" aria-label="Recharger Vestiaire" title="Recharger Vestiaire"><RotateCw aria-hidden="true" /></button>
          <a href={VESTIAIRE_URL} target="_blank" rel="noopener noreferrer" className="vestiaire-external" aria-label="Ouvrir Vestiaire dans un nouvel onglet"><span>Site complet</span><ArrowUpRight aria-hidden="true" /></a>
        </div>
      </div>
      <div className="vestiaire-frame-container">
        {!loaded && <div className="vestiaire-loading" role="status"><span className="vestiaire-loader" aria-hidden="true" /><p>{slow ? "Le chargement prend un peu de temps." : "Ouverture de Vestiaire…"}</p>{slow && <a href={VESTIAIRE_URL} target="_blank" rel="noopener noreferrer">Ouvrir Vestiaire directement<ArrowUpRight aria-hidden="true" /></a>}</div>}
        <iframe
          ref={frame}
          key={version}
          src={VESTIAIRE_URL}
          title="Vestiaire — équipement et fiches produit Caméléon"
          className="vestiaire-frame"
          loading="eager"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
          onLoad={(event) => { if (event.currentTarget.getAttribute("src") === VESTIAIRE_URL) setLoaded(true); }}
        />
      </div>
    </main>
  );
}
