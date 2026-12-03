import { authGuard, authFailure } from "@/lib/auth-guard";
import { cookies } from "next/headers";
import { STAFF_COOKIE, getCurrentStaff } from "@/lib/auth";
import { StaffError, changePassword } from "@/lib/staff";
import { passwordChangeInput } from "@/lib/staff-input";
import { fail, invalid, json, readJson } from "@/lib/api";

/** Changer son mot de passe : les autres sessions du compte sont fermées. */
export async function POST(request: Request) {
  const staff = await getCurrentStaff();
  if (!staff) return fail(401, "Non connecté");
  try { await authGuard(request, "change-password", staff._id, 5); } catch (e) { return authFailure(e); }
  const parsed = passwordChangeInput.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await changePassword(staff._id, parsed.data.current, parsed.data.next, (await cookies()).get(STAFF_COOKIE)?.value);
    return json({ ok: true });
  } catch (error) {
    if (error instanceof StaffError) return fail(error.code === "invalid-password" ? 422 : 404, error.message);
    throw error;
  }
}
