"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { RiskLevelId } from "@/lib/domain";

export interface MapSpot {
  id: string;
  name: string;
  city: string;
  lat: number;
  lon: number;
  level: RiskLevelId;
  levelTitle: string;
  waveHeight: number | null;
  reports: number;
}

const COLORS: Record<RiskLevelId, string> = { low: "#1f9d55", moderate: "#f2b807", high: "#7b3fbf" };
const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Carte Leaflet + OpenStreetMap, chargée côté navigateur uniquement (≈ 40 ko). */
export function MapView({ spots }: { spots: MapSpot[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | undefined;

    import("leaflet").then((L) => {
      if (cancelled || !ref.current) return;
      map = L.map(ref.current, { scrollWheelZoom: false, attributionControl: true });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const flag = (s: MapSpot, size: number) =>
        `<span aria-hidden="true" style="display:block;width:${size}px;height:${size}px;background:${COLORS[s.level]};clip-path:polygon(0 0,100% 0,68% 50%,100% 100%,0 100%)"></span>`;
      // Vue large : drapeau seul (moins de chevauchements). Vue rapprochée : drapeau + houle.
      const iconFor = (s: MapSpot, detailed: boolean) => {
        const wave = s.waveHeight === null ? s.name : `${String(s.waveHeight).replace(".", ",")} m`;
        return L.divIcon({
          className: "",
          iconSize: [0, 0],
          html: detailed
            ? `<span style="position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:6px;white-space:nowrap;background:hsl(var(--cq-stage));color:#fff;font:700 12px/1 var(--font-host),sans-serif;padding:5px 9px 5px 7px;border-radius:999px;box-shadow:0 0 0 2px hsl(var(--cq-card)),var(--shadow-sm)">${flag(s, 12)}${escape(wave)}</span>`
            : `<span style="position:absolute;transform:translate(-50%,-50%);display:inline-flex;padding:5px;background:hsl(var(--cq-stage));border-radius:999px;box-shadow:0 0 0 2px hsl(var(--cq-card)),var(--shadow-sm)">${flag(s, 11)}</span>`,
        });
      };
      const DETAIL_ZOOM = 8;

      const markers = spots.map((s) => {
        const icon = iconFor(s, false);
        const marker = L.marker([s.lat, s.lon], { icon, title: `${s.name} : ${s.levelTitle}`, keyboard: true });
        marker.bindPopup(
          `<strong style="font-size:15px">${escape(s.name)}</strong><br/>${escape(s.city)}<br/>${escape(s.levelTitle)}${
            s.reports ? `, ${s.reports} signalement(s) cette semaine` : ""
          }<br/><a href="/spots/${encodeURIComponent(s.id)}">Voir le spot</a>`,
        );
        return marker.addTo(map!);
      });

      const refresh = () => {
        const detailed = map!.getZoom() >= DETAIL_ZOOM;
        markers.forEach((m, i) => m.setIcon(iconFor(spots[i], detailed)));
      };
      map.on("zoomend", refresh);
      if (markers.length) map.fitBounds(L.featureGroup(markers).getBounds().pad(0.15));
      else map.setView([46.5, -2], 5);
      refresh();
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [spots]);

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Carte des spots avec leur niveau de risque"
      className="h-[60dvh] min-h-80 overflow-hidden rounded-[0.875rem] bg-sunken md:h-[70dvh]"
    />
  );
}
