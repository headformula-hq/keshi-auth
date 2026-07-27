import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import type { AuthConfig } from "./config";

const { getUser } = vi.hoisted(() => ({ getUser: vi.fn() }));

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getUser } }),
}));

const { createAuthProxy, AUTH_PROXY_MATCHER } = await import("./proxy");

const auth: AuthConfig = {
  appName: "Test",
  providers: ["otp"],
  callbackPath: "/auth/callback",
  paths: { signIn: "/login", afterSignIn: "/app", afterSignOut: "/", protected: ["/app", "/onboarding"] },
};
const { proxy } = createAuthProxy(auth);

const richiesta = (path: string) => new NextRequest(new URL(path, "https://esempio.app"));

beforeEach(() => {
  getUser.mockReset();
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
  vi.stubEnv("NODE_ENV", "production");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

test("un utente autenticato passa sulle route protette", async () => {
  getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
  const res = await proxy(richiesta("/app/avvisi"));
  expect(res.status).toBe(200);
});

test("senza utente le route protette rimandano all'accesso, ricordando dove voleva andare", async () => {
  getUser.mockResolvedValue({ data: { user: null } });
  const res = await proxy(richiesta("/app/avvisi?filtro=x"));
  expect(res.status).toBe(307);
  const location = new URL(res.headers.get("location")!);
  expect(location.pathname).toBe("/login");
  expect(location.searchParams.get("next")).toBe("/app/avvisi?filtro=x");
});

test("le route pubbliche passano senza utente", async () => {
  getUser.mockResolvedValue({ data: { user: null } });
  const res = await proxy(richiesta("/"));
  expect(res.status).toBe(200);
});

test("una route che somiglia a una protetta non viene protetta", async () => {
  getUser.mockResolvedValue({ data: { user: null } });
  const res = await proxy(richiesta("/applicazioni"));
  expect(res.status).toBe(200);
});

test("in produzione senza credenziali le route protette non restano aperte", async () => {
  // Env mancanti in produzione sono una misconfigurazione: meglio negare
  // l'accesso che servire dati a chiunque passi.
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  const res = await proxy(richiesta("/app"));
  expect(res.status).toBe(307);
  expect(new URL(res.headers.get("location")!).pathname).toBe("/login");
  expect(getUser).not.toHaveBeenCalled();
});

test("in sviluppo senza credenziali si passa, per non bloccare il lavoro locale", async () => {
  vi.stubEnv("NODE_ENV", "development");
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  const res = await proxy(richiesta("/app"));
  expect(res.status).toBe(200);
});

test("se Supabase non risponde, le route protette restano chiuse", async () => {
  getUser.mockRejectedValue(new Error("network"));
  const res = await proxy(richiesta("/app/avvisi"));
  expect(res.status).toBe(307);
  expect(new URL(res.headers.get("location")!).pathname).toBe("/login");
});

test("se Supabase non risponde, le pagine pubbliche restano servite", async () => {
  // Il matcher del proxy copre anche marketing e prezzi: un disservizio
  // dell'autenticazione non deve buttare giù il sito intero.
  getUser.mockRejectedValue(new Error("network"));
  const res = await proxy(richiesta("/"));
  expect(res.status).toBe(200);
});

test("il matcher esclude le rotte tecniche e gli asset", () => {
  // AUTH_PROXY_MATCHER è solo di riferimento (createAuthProxy non lo
  // riesporta più: Next vuole il `config` dell'app come oggetto letterale,
  // vedi README). Qui verifichiamo che il valore da ricopiare sia corretto.
  expect(AUTH_PROXY_MATCHER).toHaveLength(1);
  expect(AUTH_PROXY_MATCHER[0]).toContain("_next/static");
});
