"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState, useTransition } from "react";
import { OtpInput } from "./OtpInput";
import { ProviderButton } from "./ProviderButton";
const ATTESA_RINVIO_S = 45;
export function SignInCard({ providers, actions, next, title = "Accedi", hint = "Ti mandiamo un codice via email. Niente password da ricordare.", emailIniziale = "", }) {
    const [email, setEmail] = useState(emailIniziale);
    const [codice, setCodice] = useState("");
    const [inviato, setInviato] = useState(false);
    const [errore, setErrore] = useState(null);
    const [attesa, setAttesa] = useState(0);
    const [pending, startTransition] = useTransition();
    // Supabase impone un intervallo minimo fra due invii allo stesso indirizzo:
    // meglio mostrare un conto alla rovescia che far scoprire il limite con un errore.
    useEffect(() => {
        if (attesa <= 0)
            return;
        const t = setTimeout(() => setAttesa((s) => s - 1), 1000);
        return () => clearTimeout(t);
    }, [attesa]);
    const chiediCodice = (formData) => {
        startTransition(async () => {
            const state = await actions.requestCode(formData);
            setErrore(state.ok ? null : (state.message ?? null));
            if (state.email)
                setEmail(state.email);
            if (state.ok) {
                setInviato(true);
                setAttesa(ATTESA_RINVIO_S);
            }
        });
    };
    const verificaCodice = (formData) => {
        startTransition(async () => {
            // In caso di successo l'action redirige e questa riga non viene raggiunta.
            const state = await actions.verifyCode(formData);
            setErrore(state.message ?? null);
        });
    };
    const conOtp = providers.includes("otp");
    const oauth = providers.filter((p) => p !== "otp");
    return (_jsxs("div", { className: "keshi-auth", children: [_jsx("h1", { className: "keshi-auth__title", children: title }), !inviato && conOtp && _jsx("p", { className: "keshi-auth__hint", children: hint }), inviato && (_jsxs("p", { className: "keshi-auth__hint", children: ["Abbiamo mandato un codice a sei cifre a ", _jsx("strong", { children: email }), ". Controlla anche lo spam."] })), errore && (_jsx("p", { className: "keshi-auth__error", role: "alert", children: errore })), conOtp && !inviato && (_jsxs("form", { action: chiediCodice, className: "keshi-auth__form", children: [_jsx("input", { className: "keshi-auth__input", name: "email", type: "email", autoComplete: "email", placeholder: "La tua email", required: true, defaultValue: email }), _jsx("button", { className: "keshi-auth__submit", type: "submit", disabled: pending, children: pending ? "Invio…" : "Invia il codice" })] })), conOtp && inviato && (_jsxs(_Fragment, { children: [_jsxs("form", { action: verificaCodice, className: "keshi-auth__form", children: [_jsx("input", { type: "hidden", name: "email", value: email }), next ? _jsx("input", { type: "hidden", name: "next", value: next }) : null, _jsx(OtpInput, { value: codice, onChange: setCodice }), _jsx("button", { className: "keshi-auth__submit", type: "submit", 
                                // Completezza = sei CIFRE, non sei caratteri: `trim()` non vede
                                // lo spazio lasciato in mezzo da un backspace su una cella
                                // centrale, e lascerebbe inviare un codice bucato.
                                disabled: pending || codice.replace(/\D/g, "").length < 6, children: pending ? "Verifica…" : "Entra" })] }), _jsx("form", { action: (formData) => {
                            formData.set("email", email);
                            chiediCodice(formData);
                        }, children: _jsx("button", { className: "keshi-auth__link", type: "submit", disabled: pending || attesa > 0, children: attesa > 0 ? `Rinvia il codice fra ${attesa}s` : "Non è arrivato? Rinvia il codice" }) }), _jsx("button", { className: "keshi-auth__link", type: "button", onClick: () => {
                            setInviato(false);
                            setCodice("");
                            setErrore(null);
                        }, children: "Usa un altro indirizzo" })] })), conOtp && oauth.length > 0 && !inviato && (_jsx("div", { className: "keshi-auth__separator", children: "oppure" })), !inviato &&
                oauth.map((provider) => (_jsx(ProviderButton, { provider: provider, next: next, action: actions.startOAuth, 
                    // Spenti mentre stiamo già inviando il codice via email: senza,
                    // si può far partire un giro OAuth con una richiesta in volo.
                    disabled: pending }, provider)))] }));
}
