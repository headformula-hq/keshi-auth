import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isProtectedPath } from "./config";
import { supabaseEnv } from "./env";
// Next pretende che il `config` di un file proxy/middleware sia un oggetto
// LETTERALE nel file dell'app: non può arrivare da un import. Questo matcher
// è quindi solo di riferimento — va ricopiato a mano nel `proxy.ts` dell'app,
// non riesportato da `createAuthProxy` (vedi il README per i dettagli).
export const AUTH_PROXY_MATCHER = [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
];
export function createAuthProxy(auth) {
    async function proxy(request) {
        let response = NextResponse.next({ request });
        const path = request.nextUrl.pathname;
        const protetta = isProtectedPath(path, auth.paths.protected);
        const env = supabaseEnv();
        // Auth non configurata. In produzione è una misconfigurazione e le route
        // protette non devono restare aperte → fail-closed. In sviluppo lasciamo
        // passare, per non bloccare chi lavora in locale senza credenziali.
        if (!env) {
            if (protetta && process.env.NODE_ENV === "production") {
                return NextResponse.redirect(new URL(auth.paths.signIn, request.nextUrl));
            }
            return response;
        }
        const supabase = createServerClient(env.url, env.anonKey, {
            global: {
                fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(10000) }),
            },
            cookies: {
                getAll: () => request.cookies.getAll(),
                setAll: (toSet) => {
                    toSet.forEach(({ name, value }) => request.cookies.set(name, value));
                    response = NextResponse.next({ request });
                    toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
                },
            },
        });
        // getUser() serve qui a rinfrescare il token e riscrivere i cookie, cosa
        // che i Server Components non possono fare. Non è però il punto di
        // autorizzazione: quello è getSessionUser/requireUser nel DAL.
        let user = null;
        try {
            const { data } = await supabase.auth.getUser();
            user = data.user;
        }
        catch (errore) {
            // auth-js rilancia tutto ciò che non è un AuthError: un guasto di rete o
            // il timeout di 10 secondi arrivano qui. Senza questa cattura il proxy
            // esplode su OGNI richiesta, comprese le pagine pubbliche che di
            // autenticazione non hanno bisogno — un disservizio dell'auth
            // diventerebbe il sito intero a 500.
            // Logghiamo perché altrimenti questo è indistinguibile da "non
            // autenticato": senza traccia, un guasto Supabase si scopre solo
            // quando qualcuno segnala di essere disconnesso senza motivo.
            console.error("[keshi-auth] proxy: Supabase non raggiungibile", errore);
            if (protetta) {
                return NextResponse.redirect(new URL(auth.paths.signIn, request.nextUrl));
            }
            return response;
        }
        if (protetta && !user) {
            const url = new URL(auth.paths.signIn, request.nextUrl);
            // Ricordiamo dove stava andando, così dopo l'accesso ci arriva.
            url.searchParams.set("next", path + request.nextUrl.search);
            return NextResponse.redirect(url);
        }
        return response;
    }
    return { proxy };
}
