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

test("safeRedirectPath ricade sul fallback quando next è assente", () => {
  expect(safeRedirectPath(null, "/app")).toBe("/app");
  expect(safeRedirectPath(undefined, "/app")).toBe("/app");
  expect(safeRedirectPath("", "/app")).toBe("/app");
});

test("resolveOrigin preferisce NEXT_PUBLIC_APP_URL e ne toglie lo slash finale", () => {
  process.env.NEXT_PUBLIC_APP_URL = "https://carato.app/";
  expect(resolveOrigin(new Headers())).toBe("https://carato.app");
});

test("resolveOrigin ricade sugli header: sui preview Vercel il dominio cambia a ogni deploy", () => {
  const h = new Headers({ "x-forwarded-host": "carato-abc123.vercel.app", "x-forwarded-proto": "https" });
  expect(resolveOrigin(h)).toBe("https://carato-abc123.vercel.app");
});

test("resolveOrigin usa http per localhost", () => {
  expect(resolveOrigin(new Headers({ host: "localhost:3000" }))).toBe("http://localhost:3000");
});

test("resolveOrigin fallisce in modo esplicito se non ha nulla da cui dedurre l'origin", () => {
  expect(() => resolveOrigin(new Headers())).toThrow(/origin/i);
});
