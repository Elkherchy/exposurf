import { getGuardians } from "@/lib/guardians";
import { GuardiansBoard } from "./GuardiansBoard";

export async function Guardians({ spotId, viewerId, name }: { spotId: string; viewerId?: string; name: string }) {
  return <GuardiansBoard spotId={spotId} name={name} initial={await getGuardians(spotId, viewerId)} />;
}
