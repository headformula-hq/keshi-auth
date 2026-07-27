import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { emailSchema, otpSchema } from "../schemas";
import { resolveOrigin, safeRedirectPath } from "../redirect";
import { createServerAuthClient } from "./client";
import { runOnSignIn } from "./sign-in";
const MSG_GENERICO = "Non è stato possibile completare l'operazione. Riprova.";
const MSG_ATTESA = "Hai richiesto un codice da poco. Attendi qualche secondo e riprova.";
// Codice errato e codice scaduto condividono il messaggio: distinguerli
// direbbe a chi tenta a caso quanto è vicino al bersaglio.
const MSG_CODICE = "Codice non valido o scaduto. Richiedine uno nuovo.";
const testo = (fd, key) => {
    const v = fd.get(key);
    return typeof v === "string" ? v : null;
};
/**
 * Il package non spedisce file con direttiva "use server": Next non gestisce in
 * modo affidabile le server action che arrivano da node_modules. L'app monta
 * queste funzioni in un proprio file "use server" (vedi README).
 */
export function createAuthActions(auth) {
    return {
        /** Primo passo: chiede a Supabase di spedire il codice a sei cifre. */
        async requestCode(formData) {
            const parsed = emailSchema.safeParse(testo(formData, "email")?.trim());
            if (!parsed.success) {
                return { ok: false, message: "Inserisci un indirizzo email valido." };
            }
            const email = parsed.data.toLowerCase();
            const supabase = await createServerAuthClient();
            const { error } = await supabase.auth.signInWithOtp({
                email,
                options: { shouldCreateUser: true },
            });
            // La risposta è identica che l'indirizzo esista o no: il contrario
            // permetterebbe di enumerare gli account registrati.
            if (error) {
                return {
                    ok: false,
                    message: error.status === 429 ? MSG_ATTESA : MSG_GENERICO,
                    email,
                };
            }
            return { ok: true, email };
        },
        /** Secondo passo: verifica il codice e apre la sessione. */
        async verifyCode(formData) {
            const email = emailSchema.safeParse(testo(formData, "email")?.trim());
            const token = otpSchema.safeParse(testo(formData, "code"));
            if (!email.success || !token.success) {
                return { ok: false, message: "Il codice è composto da 6 cifre." };
            }
            const supabase = await createServerAuthClient();
            const { data, error } = await supabase.auth.verifyOtp({
                email: email.data.toLowerCase(),
                token: token.data,
                type: "email",
            });
            if (error || !data.user) {
                return { ok: false, message: MSG_CODICE, email: email.data.toLowerCase() };
            }
            const target = await runOnSignIn(auth, data.user, testo(formData, "next"));
            redirect(target);
        },
        /**
         * Avvia il giro presso Google o GitHub. Consumata come `<form action>`, il
         * cui tipo React è `void | Promise<void>`: un `return` con l'esito non
         * arriverebbe mai a nessuno, quindi ogni fallimento passa dallo stesso
         * canale del callback, `?error=oauth`, invece di restituire uno stato che
         * nessun chiamante può leggere.
         */
        async startOAuth(formData) {
            const provider = testo(formData, "provider");
            if (provider !== "google" && provider !== "github") {
                redirect(`${auth.paths.signIn}?error=oauth`);
            }
            if (!auth.providers.includes(provider)) {
                redirect(`${auth.paths.signIn}?error=oauth`);
            }
            const origin = resolveOrigin(await headers());
            const next = safeRedirectPath(testo(formData, "next"), auth.paths.afterSignIn);
            const supabase = await createServerAuthClient();
            const { data, error } = await supabase.auth.signInWithOAuth({
                provider,
                options: {
                    redirectTo: `${origin}${auth.callbackPath}?next=${encodeURIComponent(next)}`,
                    // Senza questo scope, un utente GitHub con indirizzo privato arriva
                    // senza email e non è collegabile agli altri suoi accessi.
                    scopes: provider === "github" ? "user:email" : undefined,
                },
            });
            if (error || !data.url)
                redirect(`${auth.paths.signIn}?error=oauth`);
            redirect(data.url);
        },
        async signOut() {
            const supabase = await createServerAuthClient();
            await supabase.auth.signOut();
            redirect(auth.paths.afterSignOut);
        },
    };
}
