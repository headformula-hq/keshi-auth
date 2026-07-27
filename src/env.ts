/**
 * Credenziali Supabase, o null se l'auth non è configurata. Restituiamo null
 * invece di lanciare perché i punti di ingresso hanno reazioni diverse: il
 * proxy fa fail-closed in produzione, la lettura di sessione risponde
 * "nessun utente", i client lanciano.
 */
export function supabaseEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return { url, anonKey };
}
