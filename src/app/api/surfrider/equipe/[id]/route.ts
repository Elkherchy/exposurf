import { getCurrentStaff } from "@/lib/auth";
import { StaffError, deleteStaff } from "@/lib/staff";
import { fail, json } from "@/lib/api";

/** Retirer un membre et fermer ses sessions (administrateurs uniquement, pas soi-même). */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/surfrider/equipe/[id]">) {
  const staff = await getCurrentStaff();
  if (!staff) return fail(401, "Non connecté");
  if (staff.role !== "admin") return fail(403, "Réservé aux administrateurs");
  const { id } = await ctx.params;
  if (id === staff._id) return fail(422, "Vous ne pouvez pas supprimer votre propre compte.");
  try {
    await deleteStaff(id);
    return json({ ok: true });
  } catch (error) {
    if (error instanceof StaffError) return fail(error.code === "not-found" ? 404 : 422, error.message);
    throw error;
  }
}
