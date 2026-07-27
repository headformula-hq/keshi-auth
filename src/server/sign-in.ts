import "server-only";
import type { User } from "@supabase/supabase-js";
import type { AuthConfig } from "../config";
import { safeRedirectPath } from "../redirect";
import { isNewUser } from "../user";

/**
 * Passaggio comune a tutti i modi di entrare (codice OTP o OAuth): esegue
 * l'hook dell'app e decide dove mandare l'utente.
 *
 * Il "next" viene dalla query string ed è filtrato; il redirectTo dell'hook
 * viene invece dal codice dell'app, quindi è fidato e passa così com'è.
 */
export async function runOnSignIn(
  auth: AuthConfig,
  user: User,
  next: unknown,
): Promise<string> {
  const fallback = safeRedirectPath(
    typeof next === "string" ? next : null,
    auth.paths.afterSignIn,
  );
  const result = await auth.onSignIn?.({
    user: { id: user.id, email: user.email ?? "", raw: user },
    isNewUser: isNewUser(user),
  });
  return result?.redirectTo ?? fallback;
}
