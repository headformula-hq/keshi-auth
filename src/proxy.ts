import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isProtectedPath, type AuthConfig } from "./config";
import { supabaseEnv } from "./env";

export function createAuthProxy(auth: AuthConfig) {
  async function proxy(request: NextRequest) {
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
        fetch: (input, init) =>
          fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(10000) }),
      },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    });

    // getUser() serve qui a rinfrescare il token e riscrivere i cookie, cosa
    // che i Server Components non possono fare. Non è però il punto di
    // autorizzazione: quello è getSessionUser/requireUser nel DAL.
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (protetta && !user) {
      const url = new URL(auth.paths.signIn, request.nextUrl);
      // Ricordiamo dove stava andando, così dopo l'accesso ci arriva.
      url.searchParams.set("next", path + request.nextUrl.search);
      return NextResponse.redirect(url);
    }
    return response;
  }

  const config = {
    matcher: [
      "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
  };

  return { proxy, config };
}
