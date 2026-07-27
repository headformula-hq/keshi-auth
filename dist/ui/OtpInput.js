"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef } from "react";
import { digitsFrom } from "./otp-paste";
const CELLE = 6;
export function OtpInput({ value, onChange, name = "code", }) {
    const celle = useRef([]);
    const cifre = value.padEnd(CELLE, " ").slice(0, CELLE).split("");
    const scrivi = (index, cifra) => {
        const prossime = cifre.slice();
        prossime[index] = cifra;
        onChange(prossime.join("").trimEnd());
    };
    const handleChange = (index, raw) => {
        const [cifra] = digitsFrom(raw, 1);
        if (!cifra)
            return;
        scrivi(index, cifra);
        celle.current[index + 1]?.focus();
    };
    const handleKeyDown = (index, e) => {
        if (e.key !== "Backspace")
            return;
        e.preventDefault();
        if (cifre[index]?.trim()) {
            scrivi(index, " ");
        }
        else if (index > 0) {
            // Backspace su una cella già vuota svuota la precedente e ci torna
            // sopra: è quello che ci si aspetta da un campo diviso in caselle.
            scrivi(index - 1, " ");
            celle.current[index - 1]?.focus();
        }
    };
    const handlePaste = (e) => {
        e.preventDefault();
        const incollate = digitsFrom(e.clipboardData.getData("text"), CELLE);
        if (!incollate.length)
            return;
        onChange(incollate.join(""));
        celle.current[Math.min(incollate.length, CELLE - 1)]?.focus();
    };
    return (_jsxs(_Fragment, { children: [_jsx("div", { className: "keshi-auth__otp", children: Array.from({ length: CELLE }, (_, i) => (_jsx("input", { ref: (el) => {
                        celle.current[i] = el;
                    }, className: "keshi-auth__otp-cell", inputMode: "numeric", autoComplete: i === 0 ? "one-time-code" : "off", maxLength: 1, "aria-label": `Cifra ${i + 1} di ${CELLE}`, value: cifre[i]?.trim() ?? "", onChange: (e) => handleChange(i, e.target.value), onKeyDown: (e) => handleKeyDown(i, e), onPaste: handlePaste }, i))) }), _jsx("input", { type: "hidden", name: name, value: value.replace(/\D/g, "") })] }));
}
