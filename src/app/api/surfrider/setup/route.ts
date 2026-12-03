import { cookies } from "next/headers";
import { STAFF_COOKIE, staffCookieOptions } from "@/lib/auth";
import { StaffError, countStaff, createSession, createStaff } from "@/lib/staff";
import { setupInput } from "@/lib/staff-input";
import { fail, invalid, json, readJson } from "@/lib/api";

/** Premier lancement : crée le compte administrateur, uniquement si aucun compte n'existe encore. */
export async function POST(request: Request) {
  if ((await countStaff()) > 0) return fail(409, "L’Espace Surfrider est déjà configuré. Connectez-vous.");
  const parsed = setupInput.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error);
  try {
    const staff = await createStaff({ ...parsed.data, role: "admin" });
    const { token } = await createSession(staff._id, request.headers.get("user-agent") ?? undefined);
    (await cookies()).set(STAFF_COOKIE, token, staffCookieOptions);
    return json({ ok: true, name: staff.name }, { status: 201 });
  } catch (error) {
    if (error instanceof StaffError) return fail(422, error.message);
    throw error;
  }
}
