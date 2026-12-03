import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { collections } from "./data";
import type { UserDoc } from "./domain";
import { SESSION_HOURS, staffFromToken, type Staff } from "./staff";

/**
 * Deux identités distinctes :
 *  - surfeur : pseudonyme, un uuid dans un cookie httpOnly (ni e-mail, ni nom, ni mot de passe) ;
 *  - personnel Surfrider : compte en base (e-mail + mot de passe), session en base, cookie httpOnly.
 */
export const UID_COOKIE = "es_uid";
export const STAFF_COOKIE = "es_staff";
/** Préférence de l'Espace Surfrider : « 0 » masque les données de démonstration sur toutes les pages. */
export const DEMO_COOKIE = "es_demo";
export const LOGIN_PATH = "/surfrider/connexion";

export const uidCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

export const staffCookieOptions = { ...uidCookieOptions, sameSite: "strict" as const, maxAge: SESSION_HOURS * 3600 };

/* ---------------------------------- Surfeurs ---------------------------------- */

export async function getCurrentUserId(): Promise<string | null> {
  return (await cookies()).get(UID_COOKIE)?.value ?? null;
}

export async function getCurrentUser(): Promise<UserDoc | null> {
  const uid = await getCurrentUserId();
  if (!uid) return null;
  const { users } = await collections();
  return users.findOne({ _id: uid });
}

/* ------------------------------ Personnel Surfrider ----------------------------- */

/** Compte connecté, vérifié en base (session non expirée). Mis en cache pour la durée de la requête. */
export const getCurrentStaff = cache(async (): Promise<Staff | null> => {
  await connection(); // lecture liée à la requête : jamais pendant le prérendu
  const token = (await cookies()).get(STAFF_COOKIE)?.value;
  return staffFromToken(token);
});

export async function isSurfrider(): Promise<boolean> {
  return (await getCurrentStaff()) !== null;
}

/** Pour les pages : renvoie le compte connecté ou redirige vers la connexion. */
export async function requireStaff(next?: string): Promise<Staff> {
  const staff = await getCurrentStaff();
  if (!staff) redirect(next ? `${LOGIN_PATH}?next=${encodeURIComponent(next)}` : LOGIN_PATH);
  return staff;
}

/** Pour les pages réservées aux administrateurs. */
export async function requireAdmin(): Promise<Staff> {
  const staff = await requireStaff();
  if (staff.role !== "admin") redirect("/surfrider");
  return staff;
}

export async function includeDemoPref(): Promise<boolean> {
  return (await cookies()).get(DEMO_COOKIE)?.value === "1";
}

/** Destination après connexion : uniquement une page de l'Espace Surfrider. */
export function safeNext(next: unknown): string {
  return typeof next === "string" && /^\/surfrider(\/[\w\-/]*)?(\?[\w=&%\-.]*)?$/.test(next) && !next.startsWith(LOGIN_PATH)
    ? next
    : "/surfrider";
}
