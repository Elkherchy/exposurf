import { connection } from "next/server";
import { getCurrentStaff } from "@/lib/auth";
import { StaffError, listStaff } from "@/lib/staff";
import { requestAccess } from "@/lib/staff-lifecycle";
import { z } from "zod";
const memberInput = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(254), antenna: z.string().trim().min(2).max(80) });
import { fail, invalid, json, readJson } from "@/lib/api";

async function admin() {
  const staff = await getCurrentStaff();
  if (!staff) return { error: fail(401, "Non connecté") };
  if (staff.role !== "admin") return { error: fail(403, "Réservé aux administrateurs") };
  return { staff };
}

/** Membres de l'équipe Surfrider (administrateurs uniquement). */
export async function GET() {
  await connection();
  const { error } = await admin();
  if (error) return error;
  return json(await listStaff());
}

/** Ajouter un membre (administrateurs uniquement). */
export async function POST(request: Request) {
  const { error, staff } = await admin();
  if (error) return error;
  const parsed = memberInput.safeParse(await readJson(request));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await requestAccess({ ...parsed.data, locale: "fr", timeZone: "Europe/Paris" }, staff!._id);
    return json({ ok: true }, { status: 201 });
  } catch (e) {
    if (e instanceof StaffError) return fail(e.code === "email-taken" ? 409 : 422, e.message);
    throw e;
  }
}
