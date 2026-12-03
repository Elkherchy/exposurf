"use client";

import { useId, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, MapPin } from "lucide-react";

export function SpotPicker({ items, activeId }: { items: { id: string; name: string; region: string }[]; activeId: string }) {
  const router = useRouter();
  const id = useId();
  const [pending, startTransition] = useTransition();
  const regions = [...new Set(items.map((item) => item.region))];
  return (
    <div className="spot-picker" aria-busy={pending}>
      <MapPin aria-hidden="true" />
      <div><label htmlFor={id}>Changer de spot</label>
        <select id={id} value={activeId} disabled={pending} onChange={(event) => startTransition(() => router.push(`/spots/${encodeURIComponent(event.target.value)}`))}>
          {regions.map((region) => <optgroup key={region} label={region}>{items.filter((item) => item.region === region).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</optgroup>)}
        </select>
      </div>
      <ChevronDown aria-hidden="true" />
    </div>
  );
}
