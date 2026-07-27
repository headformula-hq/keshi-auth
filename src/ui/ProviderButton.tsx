"use client";
import { useFormStatus } from "react-dom";
import { GitHubIcon, GoogleIcon } from "./icons";

const ETICHETTA = {
  google: "Continua con Google",
  github: "Continua con GitHub",
} as const;

function Bottone({
  provider,
  disabled,
}: {
  provider: "google" | "github";
  disabled?: boolean;
}) {
  // useFormStatus deve stare dentro il form, non nel componente che lo rende:
  // per questo il bottone è un componente a parte.
  const { pending } = useFormStatus();
  // `pending` copre solo QUESTO form: ogni bottone provider ha il suo. Il
  // `disabled` che arriva da fuori serve a spegnerli tutti mentre l'utente sta
  // già facendo altro, per esempio aspettando il codice via email.
  return (
    <button
      type="submit"
      className="keshi-auth__provider"
      disabled={pending || disabled}
    >
      {provider === "google" ? <GoogleIcon /> : <GitHubIcon />}
      {ETICHETTA[provider]}
    </button>
  );
}

export function ProviderButton({
  provider,
  next,
  action,
  disabled,
}: {
  provider: "google" | "github";
  next?: string;
  // React accetta come `action` di un form solo void o Promise<void>. Teniamo
  // questa firma invece di adattare con un handler client: così il form resta
  // una vera server action e continua a funzionare anche senza JavaScript.
  action: (formData: FormData) => void | Promise<void>;
  disabled?: boolean;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="provider" value={provider} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Bottone provider={provider} disabled={disabled} />
    </form>
  );
}
