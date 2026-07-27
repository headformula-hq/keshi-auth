import { afterEach, expect, test } from "vitest";
import { resolveOrigin, safeRedirectPath } from "./redirect";

afterEach(() => {
  delete process.env.NEXT_PUBLIC_APP_URL;
});

test("safeRedirectPath accetta i path interni", () => {
  expect(safeRedirectPath("/app/avvisi", "/app")).toBe("/app/avvisi");
  expect(safeRedirectPath("/app?filtro=x", "/app")).toBe("/app?filtro=x");
});

test("safeRedirectPath scarta tutto ciò che può portare fuori dal sito", () => {
  // Un "next" arriva dalla query string, quindi è input dell'utente: se lo
  // seguissimo alla cieca avremmo un open redirect utilizzabile per phishing.
  expect(safeRedirectPath("https://evil.example/x", "/app")).toBe("/app");
  expect(safeRedirectPath("//evil.example/x", "/app")).toBe("/app");
  expect(safeRedirectPath("/\\evil.example/x", "/app")).toBe("/app");
  expect(safeRedirectPath("javascript:alert(1)", "/app")).toBe("/app");
  expect(safeRedirectPath("app/avvisi", "/app")).toBe("/app");
});

test("safeRedirectPath neutralizza tab e a-capo, che il browser toglie da sé", () => {
  // Il parser URL scarta \t \n \r prima di interpretare l'indirizzo: senza
  // ripulirli, "/\t/evil.example" supera un controllo su "//" e poi il
  // browser lo risolve comunque su evil.example.
  expect(safeRedirectPath("/\t/evil.example", "/app")).toBe("/app");
  expect(safeRedirectPath("/\n/evil.example", "/app")).toBe("/app");
  expect(safeRedirectPath("/\r/evil.example", "/app")).toBe("/app");
  expect(safeRedirectPath("/\t\t/evil.example", "/app")).toBe("/app");
  expect(safeRedirectPath("/\t\\evil.example", "/app")).toBe("/app");
});

test("safeRedirectPath: nessun input ostile esce dal dominio una volta risolto", () => {
  // Verifica del comportamento vero: come lo leggerebbe un browser.
  const ostili = [
    "/\t/evil.example", "/\n/evil.example", "//evil.example", "/\\evil.example",
    "https://evil.example", "javascript:alert(1)", " //evil.example",
  ];
  for (const next of ostili) {
    const risolto = new URL(safeRedirectPath(next, "/app"), "https://esempio.app");
    expect(risolto.host).toBe("esempio.app");
  }
});

test("safeRedirectPath ricade sul fallback quando next è assente", () => {
  expect(safeRedirectPath(null, "/app")).toBe("/app");
  expect(safeRedirectPath(undefined, "/app")).toBe("/app");
  expect(safeRedirectPath("", "/app")).toBe("/app");
});

test("resolveOrigin: con gli header presenti vincono loro anche se NEXT_PUBLIC_APP_URL è impostata (regressione: l'OAuth da preview non deve più tornare in produzione)", () => {
  process.env.NEXT_PUBLIC_APP_URL = "https://esempio.app";
  const h = new Headers({ host: "localhost:3001" });
  expect(resolveOrigin(h)).toBe("http://localhost:3001");
});

test("resolveOrigin ricade sugli header: sui preview Vercel il dominio cambia a ogni deploy", () => {
  const h = new Headers({ "x-forwarded-host": "esempio-abc123.vercel.app", "x-forwarded-proto": "https" });
  expect(resolveOrigin(h)).toBe("https://esempio-abc123.vercel.app");
});

test("resolveOrigin usa http per localhost", () => {
  expect(resolveOrigin(new Headers({ host: "localhost:3000" }))).toBe("http://localhost:3000");
});

test("resolveOrigin ricade su NEXT_PUBLIC_APP_URL quando la richiesta non porta alcun header", () => {
  process.env.NEXT_PUBLIC_APP_URL = "https://esempio.app/";
  expect(resolveOrigin(new Headers())).toBe("https://esempio.app");
});

test("resolveOrigin fallisce in modo esplicito se non ha nulla da cui dedurre l'origin", () => {
  expect(() => resolveOrigin(new Headers())).toThrow(/origin/i);
});
