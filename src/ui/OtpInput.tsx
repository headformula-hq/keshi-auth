"use client";
import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { digitsFrom } from "./otp-paste";

const CELLE = 6;

export function OtpInput({
  value,
  onChange,
  name = "code",
}: {
  value: string;
  onChange: (next: string) => void;
  name?: string;
}) {
  const celle = useRef<(HTMLInputElement | null)[]>([]);
  const cifre = value.padEnd(CELLE, " ").slice(0, CELLE).split("");

  const scrivi = (index: number, cifra: string) => {
    const prossime = cifre.slice();
    prossime[index] = cifra;
    onChange(prossime.join("").trimEnd());
  };

  const handleChange = (index: number, raw: string) => {
    const [cifra] = digitsFrom(raw, 1);
    if (!cifra) return;
    scrivi(index, cifra);
    celle.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Backspace") return;
    e.preventDefault();
    if (cifre[index]?.trim()) {
      scrivi(index, " ");
    } else if (index > 0) {
      // Backspace su una cella già vuota svuota la precedente e ci torna
      // sopra: è quello che ci si aspetta da un campo diviso in caselle.
      scrivi(index - 1, " ");
      celle.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const incollate = digitsFrom(e.clipboardData.getData("text"), CELLE);
    if (!incollate.length) return;
    onChange(incollate.join(""));
    celle.current[Math.min(incollate.length, CELLE - 1)]?.focus();
  };

  return (
    <>
      <div className="keshi-auth__otp">
        {Array.from({ length: CELLE }, (_, i) => (
          <input
            key={i}
            ref={(el) => {
              celle.current[i] = el;
            }}
            className="keshi-auth__otp-cell"
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={1}
            aria-label={`Cifra ${i + 1} di ${CELLE}`}
            value={cifre[i]?.trim() ?? ""}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
          />
        ))}
      </div>
      {/* Solo cifre: internamente le celle vuote sono spazi, e uno spazio in
          mezzo (backspace su una cella centrale) altrimenti finirebbe nel
          campo inviato. */}
      <input type="hidden" name={name} value={value.replace(/\D/g, "")} />
    </>
  );
}
