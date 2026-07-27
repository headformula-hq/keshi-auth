/**
 * Un "next" arriva dalla query string, quindi è input non fidato. Accettiamo
 * solo path interni: qualsiasi altra forma diventerebbe un open redirect,
 * cioè un link del nostro dominio che sbatte l'utente su un sito altrui.
 */
export declare function safeRedirectPath(next: string | null | undefined, fallback: string): string;
/**
 * Origin su cui il provider OAuth deve rimandare l'utente. In produzione lo
 * fissiamo con NEXT_PUBLIC_APP_URL; sui deploy preview di Vercel il dominio
 * cambia a ogni push, quindi lì ricadiamo sugli header della richiesta.
 */
export declare function resolveOrigin(headers: Headers): string;
