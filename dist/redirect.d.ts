/**
 * Un "next" arriva dalla query string, quindi è input non fidato. Accettiamo
 * solo path interni: qualsiasi altra forma diventerebbe un open redirect,
 * cioè un link del nostro dominio che sbatte l'utente su un sito altrui.
 */
export declare function safeRedirectPath(next: string | null | undefined, fallback: string): string;
/**
 * Origin su cui il provider OAuth deve rimandare l'utente. L'origin della
 * richiesta viene PRIMA della variabile configurata: è l'unico modo perché un
 * deploy preview (dominio diverso a ogni push) e lo sviluppo su una porta non
 * standard tornino su sé stessi invece che in produzione. Il confine di
 * sicurezza non è qui: Supabase accetta soltanto i redirect URL dichiarati
 * nella sua allowlist, quindi un Host contraffatto non porta da nessuna parte.
 */
export declare function resolveOrigin(headers: Headers): string;
