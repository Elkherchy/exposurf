"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import Link from "next/link";
import { MapPin, ShieldCheck, Timer } from "lucide-react";
import { SurfMark } from "./AnimatedHero";

const USAGES = [
  { title: "Observer", tag: "Avant la session", copy: "Houle, vent et qualité de l’eau, au même endroit.", action: "Les spots", href: "#explorer", color: "var(--ecume-ocean)", Icon: MapPin },
  { title: "Surfer", tag: "Dans l’eau", copy: "Votre temps dans l’eau, une session à la fois.", action: "Ma session", href: "/session", color: "var(--ecume-surf)", Icon: Timer },
  { title: "Protéger", tag: "Après la session", copy: "Vos observations pour mieux connaître l’océan.", action: "Signaler", href: "/signaler", color: "var(--ecume-foam)", Icon: ShieldCheck },
];
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const spotlight = (event: PointerEvent<HTMLElement>) => {
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--spot-x", `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty("--spot-y", `${event.clientY - box.top}px`);
};

export function OceanStory() {
  const section = useRef<HTMLElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const traveller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = section.current;
    const destination = target.current;
    const flying = traveller.current;
    if (!element || !destination || !flying) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      const mobile = innerWidth <= 860;
      const motionTop = mobile ? destination.closest(".replica-story-deck")!.getBoundingClientRect().top : rect.top;
      const progress = reduced.matches ? 1 : clamp((innerHeight * .87 - motionTop) / (innerHeight * (mobile ? .52 : .68)));
      const open = clamp((progress - .28) / .72);
      element.style.setProperty("--story-progress", String(progress));
      element.style.setProperty("--story-open", String(open));
      destination.closest<HTMLElement>(".replica-story-deck")!.dataset.landed = String(progress === 1);
      const source = document.querySelector<HTMLElement>("[data-hero-traveller-source]");
      if (source && progress > 0 && progress < 1 && !reduced.matches && !mobile) {
        const from = source.getBoundingClientRect();
        const to = destination.getBoundingClientRect();
        const ease = progress * progress * (3 - 2 * progress);
        const size = from.width + (to.width - from.width) * ease;
        flying.style.cssText = `opacity:1;left:${from.left + (to.left - from.left) * ease}px;top:${from.top + (to.top - from.top) * ease - Math.sin(progress * Math.PI) * 60}px;width:${size}px;height:${size}px;transform:rotate(${(1 - ease) * 12}deg);`;
        source.style.opacity = "0";
        destination.style.opacity = "0";
      } else {
        flying.style.opacity = "0";
        if (source) source.style.opacity = "1";
        destination.style.opacity = "1";
      }
      element.querySelectorAll<HTMLElement>(".replica-story-slip").forEach((slip, index) => {
        const reveal = reduced.matches ? 1 : clamp((progress - .48 - index * .1) / .25);
        slip.style.setProperty("--slip-y", `${-(1 - reveal) * (115 + index * 95)}px`);
        slip.style.setProperty("--slip-scale", String(.88 + reveal * .12));
        slip.style.setProperty("--slip-opacity", String(reveal));
        slip.dataset.open = String(reveal === 1);
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
      const source = document.querySelector<HTMLElement>("[data-hero-traveller-source]");
      if (source) source.style.opacity = "1";
    };
  }, []);

  return (
    <section className="replica-story" ref={section} aria-labelledby="story-title">
      <div className="replica-story-inner">
        <div className="replica-story-copy"><p className="replica-story-eyebrow">LES TROIS RÉFLEXES</p><h2 id="story-title">Trois usages.<br />Un même océan.</h2><p>Chaque moment de votre session a son espace. Retrouvez-les tous dans votre compte Écume.</p><ul>{USAGES.map(({ title, copy, color }) => <li key={title} style={{ "--usage-color": color } as CSSProperties}><b>{title}.</b> {copy}</li>)}</ul><Link href="/bienvenue">Créer mon profil</Link></div>
        <div className="replica-story-deck">
          <div className="replica-account-card" onPointerMove={spotlight}><SurfMark className="replica-account-watermark" /><div ref={target} className="replica-account-tile"><SurfMark /></div><span className="replica-account-chip">3 réflexes</span><div className="replica-account-bottom"><span>VOTRE COMPTE ÉCUME</span><strong>L’océan vous appelle.</strong><p>Un profil. Toutes vos sessions.</p></div></div>
          <div className="replica-story-slips">{USAGES.map(({ title, tag, copy, action, href, color, Icon }) => <Link key={title} href={href} className="replica-story-slip" onPointerMove={spotlight} style={{ "--usage-color": color } as CSSProperties}><span className="replica-slip-icon"><Icon aria-hidden="true" /></span><span className="replica-slip-body"><span><b>{title}</b><small>{tag}</small></span><span>{copy}</span></span><span className="replica-slip-action">{action}</span></Link>)}</div>
        </div>
      </div>
      <div className="replica-story-traveller" ref={traveller} aria-hidden="true"><SurfMark /></div>
    </section>
  );
}
