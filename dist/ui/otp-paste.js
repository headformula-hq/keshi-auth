// Chi incolla il codice si porta dietro spazi, trattini o l'intera frase
// dell'email. Teniamo solo le cifre, nell'ordine in cui appaiono.
export function digitsFrom(raw, max = 6) {
    return raw.replace(/\D/g, "").slice(0, max).split("");
}
