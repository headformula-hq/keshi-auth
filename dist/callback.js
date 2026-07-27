import { NextResponse } from "next/server";
import { createServerAuthClient } from "./server/client";
import { runOnSignIn } from "./server/sign-in";
import { safeRedirectPath } from "./redirect";
export function createCallbackHandler(auth) {
    return async function GET(request) {
        const params = request.nextUrl.searchParams;
        const fallita = () => {
            const url = new URL(auth.paths.signIn, request.nextUrl);
            url.searchParams.set("error", "oauth");
            // Chi riprova dopo un fallimento deve ancora atterrare dove stava
            // andando: next resta input non fidato anche su questo ramo.
            const next = safeRedirectPath(params.get("next"), "");
            if (next)
                url.searchParams.set("next", next);
            return NextResponse.redirect(url);
        };
        // Il provider rimanda qui anche quando l'utente nega il consenso.
        if (params.get("error") || !params.get("code"))
            return fallita();
        let utente = null;
        try {
            const supabase = await createServerAuthClient();
            const { data, error } = await supabase.auth.exchangeCodeForSession(params.get("code"));
            if (error || !data.user)
                return fallita();
            utente = data.user;
        }
        catch (errore) {
            // Stessa ragione del proxy: auth-js rilancia tutto ciò che non è un
            // AuthError, quindi rete giù o timeout di 10s arrivano qui. Senza
            // cattura l'utente vedrebbe una pagina di errore grezza al posto del
            // ritorno guidato alla pagina di accesso.
            // Logghiamo perché senza questo un consenso negato e un'infrastruttura
            // giù finiscono nello stesso ?error=oauth, indistinguibili nei log.
            console.error("[keshi-auth] callback: scambio del codice fallito", errore);
            return fallita();
        }
        const target = await runOnSignIn(auth, utente, params.get("next"));
        return NextResponse.redirect(new URL(target, request.nextUrl));
    };
}
