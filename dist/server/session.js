import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseEnv } from "../env";
import { createServerAuthClient } from "./client";
/**
 * Utente della richiesta corrente, verificato da Supabase. Memoizzata per
 * render pass: un layout e tre componenti possono chiamarla senza moltiplicare
 * le chiamate di rete.
 *
 * Questa, non il proxy, è la verifica autorevole: il proxy fa un controllo
 * ottimistico, qui si decide davvero chi è l'utente.
 */
export const getSessionUser = cache(async () => {
    // Auth non configurata: nessun utente, l'app resta usabile in modalità pubblica.
    if (!supabaseEnv())
        return null;
    const supabase = await createServerAuthClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user)
        return null;
    return { id: data.user.id, email: data.user.email ?? "" };
});
/** Come getSessionUser, ma non torna mai senza utente: redirige e basta. */
export async function requireUser(auth) {
    const user = await getSessionUser();
    if (!user)
        redirect(auth.paths.signIn);
    return user;
}
