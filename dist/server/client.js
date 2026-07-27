import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseEnv } from "../env";
// Fetch con timeout: senza, una chiamata a Supabase può restare appesa finché
// la funzione non viene uccisa, e l'utente resta a fissare una pagina bianca.
const fetchWithTimeout = (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(10000) });
export async function createServerAuthClient() {
    const env = supabaseEnv();
    if (!env) {
        throw new Error("keshi-auth: NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY sono obbligatorie.");
    }
    const cookieStore = await cookies();
    return createServerClient(env.url, env.anonKey, {
        global: { fetch: fetchWithTimeout },
        cookies: {
            getAll: () => cookieStore.getAll(),
            setAll: (toSet) => {
                try {
                    toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
                }
                catch {
                    // Chiamato durante il render di un Server Component, dove Next vieta
                    // di scrivere cookie. Ignorabile: il refresh del token avviene nel proxy.
                    // Questo throw è previsto in quel contesto e succede a OGNI render di
                    // Server Component che passa di qui: deliberatamente non lo logghiamo,
                    // altrimenti sommergerebbe i log e nasconderebbe i due casi che contano
                    // davvero (proxy e callback). Non "sistemare" aggiungendo un log qui.
                }
            },
        },
    });
}
