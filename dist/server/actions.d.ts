import "server-only";
import type { AuthConfig } from "../config";
export type ActionState = {
    ok: boolean;
    message?: string;
    email?: string;
};
/**
 * Il package non spedisce file con direttiva "use server": Next non gestisce in
 * modo affidabile le server action che arrivano da node_modules. L'app monta
 * queste funzioni in un proprio file "use server" (vedi README).
 */
export declare function createAuthActions(auth: AuthConfig): {
    /** Primo passo: chiede a Supabase di spedire il codice a sei cifre. */
    requestCode(formData: FormData): Promise<ActionState>;
    /** Secondo passo: verifica il codice e apre la sessione. */
    verifyCode(formData: FormData): Promise<ActionState>;
    /** Avvia il giro presso Google o GitHub. */
    startOAuth(formData: FormData): Promise<ActionState>;
    signOut(): Promise<never>;
};
