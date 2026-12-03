import { connection } from "next/server";
import { getCurrentStaff } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/staff";
import { fail, json } from "@/lib/api";

/** Compte connecté (sans aucune donnée sensible). */
export async function GET() {
  await connection();
  const staff = await getCurrentStaff();
  if (!staff) return fail(401, "Non connecté");
  return json({ id: staff._id, name: staff.name, email: staff.email, role: staff.role, roleLabel: ROLE_LABEL[staff.role] });
}
