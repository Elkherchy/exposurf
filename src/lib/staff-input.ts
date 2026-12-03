import { z } from "zod";
import { PASSWORD_MAX, PASSWORD_MIN } from "./password";

const email = z.string().trim().max(254).email("Adresse e-mail invalide");
const password = z
  .string()
  .min(PASSWORD_MIN, `Au moins ${PASSWORD_MIN} caractères`)
  .max(PASSWORD_MAX, `Au plus ${PASSWORD_MAX} caractères`);

export const loginInput = z.object({
  email,
  password: z.string().min(1, "Mot de passe requis").max(PASSWORD_MAX),
  next: z.string().optional(),
});

export const setupInput = z.object({ name: z.string().trim().min(2, "Au moins 2 caractères").max(80), email, password });

export const memberInput = setupInput.extend({ role: z.enum(["admin", "analyste"]) });

export const passwordChangeInput = z.object({ current: z.string().min(1, "Mot de passe actuel requis"), next: password });
