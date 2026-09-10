"use client";
import { useEffect, useState, useTransition } from "react";
import type { AuthProvider } from "../config";
import type { ActionState } from "../server/actions";
import { OtpInput } from "./OtpInput";
import { ProviderButton } from "./ProviderButton";

const ATTESA_RINVIO_S = 45;

export function SignInCard({
  providers,
  actions,
  next,
  title = "Accedi",
  hint = "Ti mandiamo un codice via email. Niente password da ricordare.",
  emailIniziale = "",
}: {
  providers: AuthProvider[];
  actions: {
    requestCode: (formData: FormData) => Promise<ActionState>;
    verifyCode: (formData: FormData) => Promise<ActionState>;
    // Vedi ProviderButton: firma imposta da React per l'action di un form.
    startOAuth: (formData: FormData) => void | Promise<void>;
  };
  next?: string;
  title?: string;
  hint?: string;
  /**
   * Indirizzo già noto a chi mostra la card: il campo nasce compilato e chi
   * accede deve solo premere. Lo usa chi arriva da un link mandato a quello
   * stesso indirizzo — un invito, una proposta da firmare — dove richiedere
   * l'email significa chiedere di ricordare a quale casella abbiamo scritto.
   * Resta modificabile: è un valore iniziale, non un vincolo.
   */
  emailIniziale?: string;
}) {
  const [email, setEmail] = useState(emailIniziale);
  const [codice, setCodice] = useState("");
  const [inviato, setInviato] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const [attesa, setAttesa] = useState(0);
  const [pending, startTransition] = useTransition();

  // Supabase impone un intervallo minimo fra due invii allo stesso indirizzo:
  // meglio mostrare un conto alla rovescia che far scoprire il limite con un errore.
  useEffect(() => {
    if (attesa <= 0) return;
    const t = setTimeout(() => setAttesa((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [attesa]);

  const chiediCodice = (formData: FormData) => {
    startTransition(async () => {
      const state = await actions.requestCode(formData);
      setErrore(state.ok ? null : (state.message ?? null));
      if (state.email) setEmail(state.email);
      if (state.ok) {
        setInviato(true);
        setAttesa(ATTESA_RINVIO_S);
      }
    });
  };

  const verificaCodice = (formData: FormData) => {
    startTransition(async () => {
      // In caso di successo l'action redirige e questa riga non viene raggiunta.
      const state = await actions.verifyCode(formData);
      setErrore(state.message ?? null);
    });
  };

  const conOtp = providers.includes("otp");
  const oauth = providers.filter((p): p is "google" | "github" => p !== "otp");

  return (
    <div className="keshi-auth">
      <h1 className="keshi-auth__title">{title}</h1>

      {!inviato && conOtp && <p className="keshi-auth__hint">{hint}</p>}
      {inviato && (
        <p className="keshi-auth__hint">
          Abbiamo mandato un codice a sei cifre a <strong>{email}</strong>. Controlla anche lo spam.
        </p>
      )}
      {errore && (
        <p className="keshi-auth__error" role="alert">
          {errore}
        </p>
      )}

      {conOtp && !inviato && (
        <form action={chiediCodice} className="keshi-auth__form">
          <input
            className="keshi-auth__input"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="La tua email"
            required
            defaultValue={email}
          />
          <button className="keshi-auth__submit" type="submit" disabled={pending}>
            {pending ? "Invio…" : "Invia il codice"}
          </button>
        </form>
      )}

      {conOtp && inviato && (
        <>
          <form action={verificaCodice} className="keshi-auth__form">
            <input type="hidden" name="email" value={email} />
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <OtpInput value={codice} onChange={setCodice} />
            <button
              className="keshi-auth__submit"
              type="submit"
              // Completezza = sei CIFRE, non sei caratteri: `trim()` non vede
              // lo spazio lasciato in mezzo da un backspace su una cella
              // centrale, e lascerebbe inviare un codice bucato.
              disabled={pending || codice.replace(/\D/g, "").length < 6}
            >
              {pending ? "Verifica…" : "Entra"}
            </button>
          </form>
          <form
            action={(formData) => {
              formData.set("email", email);
              chiediCodice(formData);
            }}
          >
            <button className="keshi-auth__link" type="submit" disabled={pending || attesa > 0}>
              {attesa > 0 ? `Rinvia il codice fra ${attesa}s` : "Non è arrivato? Rinvia il codice"}
            </button>
          </form>
          <button
            className="keshi-auth__link"
            type="button"
            onClick={() => {
              setInviato(false);
              setCodice("");
              setErrore(null);
            }}
          >
            Usa un altro indirizzo
          </button>
        </>
      )}

      {conOtp && oauth.length > 0 && !inviato && (
        <div className="keshi-auth__separator">oppure</div>
      )}

      {!inviato &&
        oauth.map((provider) => (
          <ProviderButton
            key={provider}
            provider={provider}
            next={next}
            action={actions.startOAuth}
            // Spenti mentre stiamo già inviando il codice via email: senza,
            // si può far partire un giro OAuth con una richiesta in volo.
            disabled={pending}
          />
        ))}
    </div>
  );
}
