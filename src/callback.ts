import { NextResponse, type NextRequest } from "next/server";
import type { AuthConfig } from "./config";
import { safeRedirectPath } from "./redirect";
import { createServerAuthClient } from "./server/client";
import { runOnSignIn } from "./server/sign-in";

export function createCallbackHandler(auth: AuthConfig) {
  return async function GET(request: NextRequest): Promise<NextResponse> {
    const params = request.nextUrl.searchParams;

    const fallita = () => {
      const url = new URL(auth.paths.signIn, request.nextUrl);
      url.searchParams.set("error", "oauth");
      return NextResponse.redirect(url);
    };

    // Il provider rimanda qui anche quando l'utente nega il consenso.
    if (params.get("error") || !params.get("code")) return fallita();

    const supabase = await createServerAuthClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(
      params.get("code")!,
    );
    if (error || !data.user) return fallita();

    const target = await runOnSignIn(auth, data.user, params.get("next"));
    return NextResponse.redirect(new URL(target, request.nextUrl));
  };
}
