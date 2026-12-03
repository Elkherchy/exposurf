import type { CSSProperties, ElementType, ReactNode } from "react";

/** Décalage d'animation : 60 ms par élément (--stagger). */
export const stagger = (index: number, base = 0): CSSProperties =>
  ({ "--delay": `${base + Math.min(index, 12) * 60}ms` }) as CSSProperties;

/**
 * Titre dont chaque mot monte derrière un masque (1 s, easing « emphasized »).
 * Le texte complet reste lisible par les lecteurs d'écran.
 */
export function HeroTitle({
  as: Tag = "h1",
  text,
  className = "",
  id,
  baseDelay = 0,
}: {
  as?: ElementType;
  text: string;
  className?: string;
  id?: string;
  baseDelay?: number;
}) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <Tag id={id} className={className} aria-label={text}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} aria-hidden="true">
          <span className="hero-word">
            <span style={stagger(i, baseDelay)}>{word}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}

export function Reveal({
  as: Tag = "div",
  index = 0,
  base = 0,
  className = "",
  children,
}: {
  as?: ElementType;
  index?: number;
  base?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag className={`reveal ${className}`} style={stagger(index, base)}>
      {children}
    </Tag>
  );
}
