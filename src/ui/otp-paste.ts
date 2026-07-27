// Chi incolla il codice si porta dietro spazi, trattini o l'intera frase
// dell'email. Teniamo solo le cifre, nell'ordine in cui appaiono.
export function digitsFrom(raw: string, max = 6): string[] {
  return raw.replace(/\D/g, "").slice(0, max).split("");
}
