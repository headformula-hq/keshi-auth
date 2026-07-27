import "server-only";
import type { AuthConfig } from "../config";
export type SessionUser = {
    id: string;
    email: string;
};
/**
 * Utente della richiesta corrente, verificato da Supabase. Memoizzata per
 * render pass: un layout e tre componenti possono chiamarla senza moltiplicare
 * le chiamate di rete.
 *
 * Questa, non il proxy, è la verifica autorevole: il proxy fa un controllo
 * ottimistico, qui si decide davvero chi è l'utente.
 */
export declare const getSessionUser: () => Promise<SessionUser | null>;
/** Come getSessionUser, ma non torna mai senza utente: redirige e basta. */
export declare function requireUser(auth: AuthConfig): Promise<SessionUser>;
