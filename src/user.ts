// Alla primissima autenticazione created_at e last_sign_in_at coincidono a meno
// di pochi millisecondi. È un'euristica, non un contratto di Supabase: va usata
// per analytics ed email di benvenuto, non per decisioni critiche. Per quelle,
// l'app faccia un upsert idempotente del profilo dentro onSignIn.
const SOGLIA_MS = 5000;

export function isNewUser(user: {
  created_at: string;
  last_sign_in_at?: string | null;
}): boolean {
  if (!user.last_sign_in_at) return true;
  const creato = Date.parse(user.created_at);
  const acceduto = Date.parse(user.last_sign_in_at);
  if (Number.isNaN(creato) || Number.isNaN(acceduto)) return false;
  return Math.abs(acceduto - creato) < SOGLIA_MS;
}
