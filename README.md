# keshi-auth

Accesso senza password per lo stack Keshi: codice OTP via email, Google, GitHub.
Next.js 16 (App Router) + Supabase.

## Installazione

```bash
npm i github:headformula-hq/keshi-auth#v0.9.0
```

Richiede già presenti nell'app: `next`, `react`, `react-dom`, `@supabase/ssr`,
`@supabase/supabase-js`, `zod`.

## Setup di una nuova app — checklist

### 1. Consegna delle email (per primo: senza, nessuno entra)

Con l'accesso solo via codice non esiste un ripiego con password. L'SMTP
integrato di Supabase consegna una manciata di email l'ora e non è utilizzabile
in produzione.

1. Supabase → Project Settings → Authentication → SMTP Settings: inserire le
   credenziali SMTP di Resend.
2. Verificare il dominio mittente su Resend (SPF e DKIM).
3. Authentication → Email Templates: mettere il codice in **entrambi** i
   template, perché Supabase usa "Confirm signup" per chi non è ancora
   registrato e "Magic Link" per chi lo è già. Modificarne uno solo significa
   mandare un link alla metà degli utenti.

   ```html
   <p>Il tuo codice di accesso è:</p>
   <p style="font-size:28px;letter-spacing:4px"><strong>{{ .Token }}</strong></p>
   <p>Scade fra 10 minuti.</p>
   ```

4. Authentication → Providers → Email: portare "Email OTP Expiration" a 600
   secondi.

### 2. Provider OAuth

1. Google Cloud Console → Credentials → OAuth client ID (Web). Authorized
   redirect URI: `https://<progetto>.supabase.co/auth/v1/callback`.
2. GitHub → Settings → Developer settings → OAuth Apps. Authorization callback
   URL: la stessa.
3. Supabase → Authentication → Providers: incollare client id e secret di
   entrambi.
4. Supabase → Authentication → URL Configuration: aggiungere il dominio di
   produzione e il pattern dei preview
   (`https://<progetto>-*.vercel.app/**`) fra i Redirect URLs.

### 3. Variabili d'ambiente

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_APP_URL=https://esempio.app
```

`NEXT_PUBLIC_APP_URL` è un **fallback**, non la fonte primaria: l'origin su cui
i provider OAuth rimandano l'utente si deduce prima di tutto dall'host della
richiesta (`x-forwarded-host`/`host`), e questa variabile entra in gioco solo
quando la richiesta non porta alcun header di host. Deve vincere la richiesta
perché sui deploy preview di Vercel il dominio cambia a ogni push e in
sviluppo la porta può non essere quella di default (es. 3000 occupata, app
partita su 3001): in entrambi i casi l'utente deve tornare da dove è partito,
non su quanto scritto in `NEXT_PUBLIC_APP_URL`. Impostarla resta comunque
necessario come rete di sicurezza per le richieste che arrivano senza header
di host.

### 4. Codice — cinque file

`lib/auth.ts`

```ts
import { defineAuth } from "keshi-auth";

export const auth = defineAuth({
  appName: "Esempio",
  providers: ["otp", "google", "github"],
  paths: {
    signIn: "/login",
    afterSignIn: "/app",
    afterSignOut: "/",
    protected: ["/app"],
  },
  onSignIn: async ({ user }) => {
    // Crea il profilo con un upsert idempotente. Non fidarti di isNewUser per
    // le decisioni che contano: è un'euristica.
  },
});
```

`lib/auth-actions.ts` — il package non spedisce file `"use server"`, quindi
l'app li dichiara qui.

```ts
"use server";
import { createAuthActions } from "keshi-auth/server";
import { auth } from "./auth";

const actions = createAuthActions(auth);

export async function requestCode(formData: FormData) {
  return actions.requestCode(formData);
}
export async function verifyCode(formData: FormData) {
  return actions.verifyCode(formData);
}
export async function startOAuth(formData: FormData): Promise<void> {
  // React vuole void dall'action di un form: il valore di ritorno non serve
  // al bottone OAuth, che in caso di successo viene comunque rediretto.
  await actions.startOAuth(formData);
}
export async function signOut() {
  return actions.signOut();
}
```

`proxy.ts`

```ts
import type { NextRequest } from "next/server";
import { createAuthProxy } from "keshi-auth/proxy";
import { auth } from "@/lib/auth";

const authProxy = createAuthProxy(auth);

// Next analizza staticamente questo file: pretende un export `proxy` che sia
// una funzione, quindi `export const { proxy } = ...` non basta — non verrebbe
// riconosciuto e il proxy non girerebbe affatto.
export function proxy(request: NextRequest) {
  return authProxy.proxy(request);
}

// E pretende che `config` sia un oggetto LETTERALE: non può arrivare dal
// package, va scritto qui. Esclude API, asset statici e immagini.
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

> **Attenzione, non "semplificare" questo file.** Next legge `proxy.ts`
> staticamente prima di eseguirlo:
> - un `export const { proxy } = ...` destrutturato NON viene riconosciuto
>   come export funzione — il proxy smette di girare in silenzio, e ogni
>   route protetta resta sguarnita senza errori a runtime.
> - `config` deve essere un oggetto letterale scritto in questo file: non può
>   provenire da un import, nemmeno da `createAuthProxy` stesso (per questo
>   `createAuthProxy` non lo restituisce più — vedi `AUTH_PROXY_MATCHER` in
>   `keshi-auth/proxy` se ti serve lo stesso pattern come riferimento).
>
> Se non rispetti questa forma, l'avvio di `next dev`/`next build` fallisce
> con errori tipo *"must export a function"* o *"can't recognize the
> exported config field"* — o, peggio, se il file viene "aggiustato" a metà
> puoi ritrovarti con route protette che rispondono 200 senza autenticare
> nessuno.

`app/auth/callback/route.ts`

```ts
import { createCallbackHandler } from "keshi-auth/callback";
import { auth } from "@/lib/auth";

export const GET = createCallbackHandler(auth);
```

`app/login/page.tsx`

```tsx
import { SignInCard } from "keshi-auth/ui";
import { auth } from "@/lib/auth";
import { requestCode, verifyCode, startOAuth } from "@/lib/auth-actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <main>
      {error === "oauth" && (
        <p role="alert">L&apos;accesso non è andato a buon fine. Riprova.</p>
      )}
      <SignInCard
        providers={auth.providers}
        actions={{ requestCode, verifyCode, startOAuth }}
        next={next}
      />
    </main>
  );
}
```

### 5. Aspetto

Importare il foglio di stile e ridefinire i token:

```css
@import "keshi-auth/styles.css";

.keshi-auth {
  --auth-fg: var(--ink);
  --auth-muted: var(--muted);
  --auth-line: var(--line);
  --auth-accent: var(--brand);
  --auth-radius: 14px;
}
```

## Leggere la sessione

```ts
import { getSessionUser, requireUser } from "keshi-auth/server";
import { auth } from "@/lib/auth";

const user = await getSessionUser();   // SessionUser | null
const sicuro = await requireUser(auth); // redirige se manca
```

`getSessionUser` è la verifica autorevole. Il proxy fa un controllo
ottimistico e serve soprattutto a rinfrescare il token: non è il posto in cui
decidere chi può vedere cosa.

## Aggiornare il modulo in un'app

```bash
rm -rf node_modules/keshi-auth
npm install keshi-auth@github:headformula-hq/keshi-auth#vX.Y.Z
```

Non basta cambiare il tag in `package.json` e rilanciare `npm install`: una
dipendenza installata da un tag git non viene ri-risolta, quindi npm risponde
"up to date" senza scaricare nulla di nuovo e il lockfile resta puntato al
commit vecchio. Va forzato cancellando `node_modules/keshi-auth` prima di
reinstallare. Poi verifica che sia arrivata davvero la versione giusta:

```bash
node -p "require('./node_modules/keshi-auth/package.json').version"
```

## Rilasciare una nuova versione

```bash
# 1. Alza la versione SENZA che npm crei il tag: il tag deve arrivare dopo dist.
npm version minor --no-git-tag-version

# 2. Test, typecheck e build.
npm run release

# 3. Un solo commit con versione e dist insieme.
git add -A && git commit -m "chore: rilascio vX.Y.Z"

# 4. Tag ANNOTATO sul commit che contiene dist, e push esplicito del tag:
#    `--follow-tags` ignora i tag leggeri e li lascia indietro in silenzio.
git tag -a vX.Y.Z -m "keshi-auth vX.Y.Z"
git push && git push origin vX.Y.Z
```

`npm version` accetta `patch`, `minor` o `major`: scegli il livello giusto
prima di lanciarlo, perché il numero finisce nel tag e nel commit. Correzioni
di rotta → `patch`, funzionalità nuove compatibili → `minor`.

`dist/` è committato apposta: le app installano dal tag senza compilare nulla.
