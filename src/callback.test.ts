import { beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import type { AuthConfig } from "./config";

vi.mock("server-only", () => ({}));

const { exchangeCodeForSession } = vi.hoisted(() => ({ exchangeCodeForSession: vi.fn() }));

vi.mock("./server/client", () => ({
  createServerAuthClient: async () => ({ auth: { exchangeCodeForSession } }),
}));

const { createCallbackHandler } = await import("./callback");

const auth: AuthConfig = {
  appName: "Test",
  providers: ["otp", "google"],
  callbackPath: "/auth/callback",
  paths: { signIn: "/login", afterSignIn: "/app", afterSignOut: "/", protected: ["/app"] },
};
const GET = createCallbackHandler(auth);

const richiesta = (qs: string) =>
  new NextRequest(new URL(`/auth/callback${qs}`, "https://esempio.app"));

const utente = {
  id: "u1",
  email: "mario@example.com",
  created_at: "2026-01-01T10:00:00Z",
  last_sign_in_at: "2026-07-27T10:00:00Z",
};

// Corpo a blocco, non freccia concisa: `mockReset()` restituisce il mock, e
// Vitest interpreta una funzione restituita da beforeEach come callback di
// teardown — la chiamerebbe a fine test, invocando il mock a vuoto.
beforeEach(() => {
  exchangeCodeForSession.mockReset();
});

test("con un codice valido apre la sessione e manda alla destinazione", async () => {
  exchangeCodeForSession.mockResolvedValue({ data: { user: utente }, error: null });
  const res = await GET(richiesta("?code=abc"));
  expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
  expect(new URL(res.headers.get("location")!).pathname).toBe("/app");
});

test("rispetta il next propagato dal provider", async () => {
  exchangeCodeForSession.mockResolvedValue({ data: { user: utente }, error: null });
  const res = await GET(richiesta("?code=abc&next=%2Fapp%2Favvisi"));
  expect(new URL(res.headers.get("location")!).pathname).toBe("/app/avvisi");
});

test("un next esterno viene scartato anche quando torna dal provider", async () => {
  exchangeCodeForSession.mockResolvedValue({ data: { user: utente }, error: null });
  const res = await GET(richiesta("?code=abc&next=https%3A%2F%2Fevil.example"));
  const location = new URL(res.headers.get("location")!);
  expect(location.host).toBe("esempio.app");
  expect(location.pathname).toBe("/app");
});

test("se l'utente nega il consenso torna all'accesso con un errore", async () => {
  const res = await GET(richiesta("?error=access_denied"));
  const location = new URL(res.headers.get("location")!);
  expect(location.pathname).toBe("/login");
  expect(location.searchParams.get("error")).toBe("oauth");
  expect(exchangeCodeForSession).not.toHaveBeenCalled();
});

test("senza codice torna all'accesso con un errore", async () => {
  const res = await GET(richiesta(""));
  expect(new URL(res.headers.get("location")!).searchParams.get("error")).toBe("oauth");
});

test("uno scambio fallito torna all'accesso con un errore", async () => {
  exchangeCodeForSession.mockResolvedValue({ data: { user: null }, error: { message: "invalid" } });
  const res = await GET(richiesta("?code=scaduto"));
  expect(new URL(res.headers.get("location")!).searchParams.get("error")).toBe("oauth");
});

test("uno scambio fallito conserva il next, così chi riprova arriva ancora dove andava", async () => {
  exchangeCodeForSession.mockResolvedValue({ data: { user: null }, error: { message: "invalid" } });
  const res = await GET(richiesta("?code=scaduto&next=%2Fapp%2Favvisi"));
  const location = new URL(res.headers.get("location")!);
  expect(location.searchParams.get("error")).toBe("oauth");
  expect(location.searchParams.get("next")).toBe("/app/avvisi");
});

test("un next esterno viene scartato anche nel ramo di fallimento", async () => {
  exchangeCodeForSession.mockResolvedValue({ data: { user: null }, error: { message: "invalid" } });
  const res = await GET(richiesta("?code=scaduto&next=https%3A%2F%2Fevil.example"));
  const location = new URL(res.headers.get("location")!);
  expect(location.searchParams.get("next")).toBeNull();
});

test("se Supabase non risponde si torna all'accesso, non a una pagina di errore", async () => {
  // auth-js rilancia ciò che non è un AuthError: senza cattura l'utente
  // vedrebbe un errore grezzo a metà del giro OAuth.
  exchangeCodeForSession.mockRejectedValue(new Error("network"));
  const res = await GET(richiesta("?code=abc"));
  expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
  const location = new URL(res.headers.get("location")!);
  expect(location.pathname).toBe("/login");
  expect(location.searchParams.get("error")).toBe("oauth");
});
