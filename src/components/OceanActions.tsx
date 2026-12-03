import { ExternalLink, HandHeart } from "lucide-react";

export function OceanActions() {
  return <aside className="panel mt-6 p-5">
    <h3 className="flex items-center gap-2 font-medium"><HandHeart aria-hidden="true" className="size-5 text-primary-ink" />Passer du signalement à l’action</h3>
    <p className="mt-2 text-sm text-ink-muted">Des déchets sur la plage ou près d’une embouchure ? Retrouvez les actions de Surfrider.</p>
    <div className="mt-4 flex flex-wrap gap-3">
      <a href="https://www.initiativesoceanes.org/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-canvas">Organiser une collecte<ExternalLink aria-hidden="true" className="size-4" /><span className="sr-only">(nouvel onglet)</span></a>
      <a href="https://www.surfrider.fr/actualites/sciences-participatives-et-intelligence-artificielle-un-duo-complementaire-sur-le-terrain/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-line-strong px-4 text-sm">Le bilan de Plastic Origins<ExternalLink aria-hidden="true" className="size-4" /><span className="sr-only">(nouvel onglet)</span></a>
    </div>
    <p className="mt-3 text-sm text-ink-muted">Plastic Origins s’est achevé en 2025 : son bilan reste une ressource pour les déchets en rivière.</p>
  </aside>;
}
