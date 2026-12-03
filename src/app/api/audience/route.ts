import { z } from "zod";
import { recordView } from "@/lib/data";
import { json, readJson } from "@/lib/api";

const input = z.object({ path: z.string().min(1).max(200) });

/**
 * Mesure d'audience exemptée de consentement : un compteur de pages vues par jour.
 * Ni cookie, ni identifiant, ni adresse IP, ni référent ne sont enregistrés.
 */
export async function POST(request: Request) {
  const parsed = input.safeParse(await readJson(request));
  if (!parsed.success) return json({ counted: false }, { status: 202 });
  const counted = await recordView(parsed.data.path);
  return json({ counted }, { status: 202 });
}
