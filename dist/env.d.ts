/**
 * Credenziali Supabase, o null se l'auth non è configurata. Restituiamo null
 * invece di lanciare perché i punti di ingresso hanno reazioni diverse: il
 * proxy fa fail-closed in produzione, la lettura di sessione risponde
 * "nessun utente", i client lanciano.
 */
export declare function supabaseEnv(): {
    url: string;
    anonKey: string;
} | null;
