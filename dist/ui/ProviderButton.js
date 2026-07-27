"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useFormStatus } from "react-dom";
import { GitHubIcon, GoogleIcon } from "./icons";
const ETICHETTA = {
    google: "Continua con Google",
    github: "Continua con GitHub",
};
function Bottone({ provider, disabled, }) {
    // useFormStatus deve stare dentro il form, non nel componente che lo rende:
    // per questo il bottone è un componente a parte.
    const { pending } = useFormStatus();
    // `pending` copre solo QUESTO form: ogni bottone provider ha il suo. Il
    // `disabled` che arriva da fuori serve a spegnerli tutti mentre l'utente sta
    // già facendo altro, per esempio aspettando il codice via email.
    return (_jsxs("button", { type: "submit", className: "keshi-auth__provider", disabled: pending || disabled, children: [provider === "google" ? _jsx(GoogleIcon, {}) : _jsx(GitHubIcon, {}), ETICHETTA[provider]] }));
}
export function ProviderButton({ provider, next, action, disabled, }) {
    return (_jsxs("form", { action: action, children: [_jsx("input", { type: "hidden", name: "provider", value: provider }), next ? _jsx("input", { type: "hidden", name: "next", value: next }) : null, _jsx(Bottone, { provider: provider, disabled: disabled })] }));
}
