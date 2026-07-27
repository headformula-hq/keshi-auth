import "server-only";
import type { User } from "@supabase/supabase-js";
import type { AuthConfig } from "../config";
/**
 * Passaggio comune a tutti i modi di entrare (codice OTP o OAuth): esegue
 * l'hook dell'app e decide dove mandare l'utente.
 *
 * Il "next" viene dalla query string ed è filtrato; il redirectTo dell'hook
 * viene invece dal codice dell'app, quindi è fidato e passa così com'è.
 */
export declare function runOnSignIn(auth: AuthConfig, user: User, next: unknown): Promise<string>;
