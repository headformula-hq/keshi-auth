import { z } from "zod";
export const emailSchema = z.email("Inserisci un indirizzo email valido.");
// Sei cifre. Normalizziamo prima di validare perché il codice viene incollato
// così com'è nell'email: con spazi, trattini o l'a capo di mezzo.
export const otpSchema = z
    .string()
    .transform((s) => s.replace(/\D/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "Il codice è composto da 6 cifre."));
