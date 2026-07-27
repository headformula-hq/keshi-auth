/**
 * Un "next" arriva dalla query string, quindi è input non fidato. Accettiamo
 * solo path interni: qualsiasi altra forma diventerebbe un open redirect,
 * cioè un link del nostro dominio che sbatte l'utente su un sito altrui.
 */
export function safeRedirectPath(
  next: string | null | undefined,
  fallback: string,
): string {
  if (!next) return fallback;
  // Il parser URL dei browser elimina tab e a-capo PRIMA di interpretare
  // l'indirizzo: "/\t/evil.example" diventa "//evil.example". Se validassimo
  // la stringa grezza approveremmo un path che il browser legge come dominio
  // esterno, cioè proprio l'open redirect che questa funzione deve impedire.
  const pulito = next.replace(/[\t\n\r]/g, "");
  if (!pulito.startsWith("/")) return fallback;
  // I browser leggono "//host" e "/\host" come URL assoluti, non come path.
  if (pulito.startsWith("//") || pulito.startsWith("/\\")) return fallback;
  return pulito;
}

/**
 * Origin su cui il provider OAuth deve rimandare l'utente. In produzione lo
 * fissiamo con NEXT_PUBLIC_APP_URL; sui deploy preview di Vercel il dominio
 * cambia a ogni push, quindi lì ricadiamo sugli header della richiesta.
 */
export function resolveOrigin(headers: Headers): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!host) {
    throw new Error(
      "keshi-auth: impossibile determinare l'origin. Configura NEXT_PUBLIC_APP_URL.",
    );
  }
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const proto = headers.get("x-forwarded-proto") ?? (isLocal ? "http" : "https");
  return `${proto}://${host}`;
}
