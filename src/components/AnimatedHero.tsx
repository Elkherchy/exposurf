"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, MapPin, ShieldCheck, Timer } from "lucide-react";

const MODES = [
  { label: "Observer", Icon: MapPin },
  { label: "Surfer", Icon: Timer },
  { label: "Protéger", Icon: ShieldCheck },
] as const;

export function SurfMark({ className = "" }: { className?: string }) {
  return <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true"><path d="M6 23c5-1 7-10 15-10 5 0 8 3 9 6-6-2-9 1-10 5M5 28c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 7 3M5 34c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 7 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

const CircuitFloor = memo(function CircuitFloor() {
  return (
    <div className="replica-circuit-world" aria-hidden="true">
      <div className="replica-board">
        <div className="replica-floor" />
        <svg viewBox="0 0 2400 2400" className="replica-circuit" fill="none">
          {Array.from({ length: 14 }, (_, i) => {
            const gap = i * 23;
            return <g key={i}><path d={`M${130 + gap} 0V${610 + gap}L${540 + gap} ${1020 + gap}H${1030 + gap}V${1490 + gap}L${1290 + gap} ${1750 + gap}V2400`} /><path d={`M2400 ${350 + gap}H${1840 - gap}L${1560 - gap} ${630 + gap}V${1120 + gap}H${950 - gap}L${690 - gap} ${1380 + gap}H0`} /><circle cx={540 + gap} cy={1020 + gap} r="4" /><circle cx={1560 - gap} cy={630 + gap} r="4" /></g>;
          })}
          <path className="replica-signal replica-signal-a" d="M400 1650H810L1080 1380V1200H1200" />
          <path className="replica-signal replica-signal-b" d="M1850 1700H1540L1350 1510V1200H1200" />
          <path className="replica-signal replica-signal-c" d="M1320 560V900L1200 1020V1200" />
        </svg>
        <div className="replica-base"><div /></div>
        {MODES.map(({ Icon }, index) => <div className={`replica-key replica-key-${index}`} key={index}><span className="replica-key-side" /><span className="replica-key-top"><Icon aria-hidden="true" /></span></div>)}
      </div>
      <span className="replica-key-label replica-label-0"><i />Observer</span>
      <span className="replica-key-label replica-label-1"><i />Surfer</span>
      <span className="replica-key-label replica-label-2"><i />Protéger</span>
    </div>
  );
});

export function AnimatedHero({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState(2);
  const root = useRef<HTMLElement>(null);
  const visible = useRef(true);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let lastWidth = -1;
    let lastHeight = -1;
    const resize = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (width === lastWidth && height === lastHeight) return;
      lastWidth = width;
      lastHeight = height;
      const mobile = width <= 920 || matchMedia("(pointer: coarse)").matches;
      element.style.setProperty("--board-scale", String(mobile ? Math.min(.32, width / 1600) : Math.max(.37, width / 2258)));
      element.style.setProperty("--phone-scale", String(width <= 860 ? Math.min(.94, width / 440) : Math.min(1.5, width / 1204)));
      if (width > 860) {
        const origin = element.getBoundingClientRect();
        const positions: { label: HTMLElement; left: number; top: number }[] = [];
        for (let index = 0; index < 3; index++) {
          const key = element.querySelector<HTMLElement>(`.replica-key-${index} .replica-key-top`);
          const label = element.querySelector<HTMLElement>(`.replica-label-${index}`);
          if (key && label) {
            const rect = key.getBoundingClientRect();
            positions.push({ label, left: rect.left - origin.left + rect.width / 2 - 30, top: rect.bottom - origin.top + 14 });
          }
        }
        for (const { label, left, top } of positions) {
          label.style.left = `${left}px`;
          label.style.top = `${top}px`;
        }
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = root.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const update = () => { element.dataset.paused = String(!visible.current || document.visibilityState !== "visible"); };
    const observer = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
      update();
    }, { rootMargin: "160px 0px" });
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    const interval = setInterval(() => {
      if (!reduced.matches && visible.current && document.visibilityState === "visible") setMode((current) => (current + 1) % 3);
    }, 6500);
    return () => clearInterval(interval);
  }, []);

  return (
    <section ref={root} className="replica-hero" data-mode={mode} aria-labelledby="home-title">
      <div className="replica-sky" aria-hidden="true" />
      <CircuitFloor />
      <div className="replica-device-scene">{children}</div>
      <div className="replica-veil" aria-hidden="true" />
      <div className="replica-copy">
        <h1 id="home-title"><span><span>Un océan.</span></span><span className="replica-headline-accent"><span>Trois réflexes.</span></span></h1>
        <p className="replica-lead">Avant, pendant et après votre session — les conditions de votre spot, votre suivi et vos observations réunis.</p>
        <div className="replica-actions"><Link href="/bienvenue" className="replica-button replica-primary">Créer mon profil</Link><a href="#explorer" className="replica-button replica-secondary">Découvrir les spots</a></div>
        <p className="replica-proof"><span><Check size={12} aria-hidden="true" /></span>Des données ouvertes. Un océan en commun.</p>
      </div>
      <div className="replica-scene-controls" role="group" aria-label="Découvrir les trois usages">{MODES.map(({ label, Icon }, index) => <button key={label} type="button" aria-pressed={mode === index} onClick={() => setMode(index)}><Icon size={15} aria-hidden="true" />{label}</button>)}</div>
    </section>
  );
}

export function DeviceFrame() {
  const front = "M98.32 34.55Q104.98 9.42 130.98 8.85L225.26 6.77Q251.25 6.2 244.59 31.33L157.03 361.94Q150.37 387.07 125.25 380.36L39.56 357.47Q14.44 350.76 21.11 325.63Z";
  return <svg className="replica-device-frame" viewBox="0 0 290 395" fill="none" aria-hidden="true"><defs><linearGradient id="surf-phone-edge" x1="190" y1="0" x2="190" y2="395" gradientUnits="userSpaceOnUse"><stop stopColor="#4e7180" /><stop offset=".3" stopColor="#243b47" /><stop offset=".65" stopColor="#0e242c" /><stop offset=".88" stopColor="#234854" /><stop offset="1" stopColor="#173b43" /></linearGradient><linearGradient id="surf-phone-lip" x1="0" y1="0" x2="0" y2="395" gradientUnits="userSpaceOnUse"><stop stopColor="#e9ebef" stopOpacity=".8" /><stop offset=".5" stopColor="#666a73" /><stop offset="1" stopColor="#33363b" /></linearGradient></defs><path d={front} transform="translate(13 10)" fill="url(#surf-phone-edge)" stroke="#676880" strokeWidth=".6" /><path d={front} transform="translate(8 6)" fill="url(#surf-phone-edge)" /><path d={front} fill="#050506" stroke="url(#surf-phone-lip)" strokeWidth="1" /><path d={front} transform="translate(2 0)" stroke="#000" strokeWidth="1.5" /><path d="M106.55 30.8Q110.4 16.3 125.4 15.97L227.1 13.73Q242.1 13.4 238.26 27.9L149.24 364Q145.4 378.5 130.91 374.63L37.49 349.67Q23 345.8 26.85 331.3Z" fill="#070a10" /><path d="m226 130 4-15q1-3 3-2l2 1-9 32-2-1q-1-1 0-4Z" fill="#565a78" /></svg>;
}
