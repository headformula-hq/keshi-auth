import { beforeEach, expect, test, vi } from "vitest";
import type { AuthConfig } from "../config";

vi.mock("server-only", () => ({}));

const { signInWithOtp, verifyOtp, signInWithOAuth, signOut, redirect, headers } = vi.hoisted(() => ({
  signInWithOtp: vi.fn(),
  verifyOtp: vi.fn(),
  signInWithOAuth: vi.fn(),
  signOut: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
  headers: vi.fn(async () => new Headers({ host: "esempio.app", "x-forwarded-proto": "https" })),
}));

vi.mock("./client", () => ({
  createServerAuthClient: async () => ({
    auth: { signInWithOtp, verifyOtp, signInWithOAuth, signOut },
  }),
}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/headers", () => ({ headers }));

const { createAuthActions } = await import("./actions");

const auth: AuthConfig = {
  appName: "Test",
  providers: ["otp", "google", "github"],
  callbackPath: "/auth/callback",
  paths: { signIn: "/login", afterSignIn: "/app", afterSignOut: "/", protected: ["/app"] },
};
const actions = createAuthActions(auth);

const fd = (entries: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
};

beforeEach(() => {
  vi.clearAllMocks();
  delete process.env.NEXT_PUBLIC_APP_URL;
});

test("requestCode chiede il codice normalizzando l'indirizzo", async () => {
  signInWithOtp.mockResolvedValue({ error: null });
  const state = await actions.requestCode(fd({ email: "  Mario@Example.com " }));
  expect(state).toEqual({ ok: true, email: "mario@example.com" });
  expect(signInWithOtp).toHaveBeenCalledWith({
    email: "mario@example.com",
    options: { shouldCreateUser: true },
  });
});

test("requestCode rifiuta un indirizzo non valido senza chiamare Supabase", async () => {
  const state = await actions.requestCode(fd({ email: "mario" }));
  expect(state.ok).toBe(false);
  expect(signInWithOtp).not.toHaveBeenCalled();
});

test("requestCode distingue il rate limit, che l'utente può risolvere aspettando", async () => {
  signInWithOtp.mockResolvedValue({ error: { status: 429, message: "rate limit" } });
  const state = await actions.requestCode(fd({ email: "mario@example.com" }));
  expect(state.ok).toBe(false);
  expect(state.message).toMatch(/attendi/i);
});

test("verifyCode entra e redirige alla destinazione", async () => {
  verifyOtp.mockResolvedValue({
    data: { user: { id: "u1", email: "mario@example.com", created_at: "2026-01-01T10:00:00Z", last_sign_in_at: "2026-07-27T10:00:00Z" } },
    error: null,
  });
  await expect(actions.verifyCode(fd({ email: "mario@example.com", code: "123 456" }))).rejects.toThrow(
    "REDIRECT:/app",
  );
  expect(verifyOtp).toHaveBeenCalledWith({
    email: "mario@example.com",
    token: "123456",
    type: "email",
  });
});

test("codice errato e codice scaduto danno lo stesso messaggio", async () => {
  verifyOtp.mockResolvedValue({ data: { user: null }, error: { status: 401, message: "Token has expired" } });
  const scaduto = await actions.verifyCode(fd({ email: "mario@example.com", code: "123456" }));
  verifyOtp.mockResolvedValue({ data: { user: null }, error: { status: 403, message: "Invalid token" } });
  const errato = await actions.verifyCode(fd({ email: "mario@example.com", code: "654321" }));
  expect(scaduto.message).toBe(errato.message);
  expect(scaduto.ok).toBe(false);
});

test("startOAuth costruisce il redirect verso il nostro callback e propaga il next", async () => {
  signInWithOAuth.mockResolvedValue({ data: { url: "https://accounts.google.com/x" }, error: null });
  await expect(actions.startOAuth(fd({ provider: "google", next: "/app/avvisi" }))).rejects.toThrow(
    "REDIRECT:https://accounts.google.com/x",
  );
  expect(signInWithOAuth).toHaveBeenCalledWith({
    provider: "google",
    options: {
      redirectTo: "https://esempio.app/auth/callback?next=%2Fapp%2Favvisi",
      scopes: undefined,
    },
  });
});

test("startOAuth chiede a GitHub lo scope sull'email", async () => {
  signInWithOAuth.mockResolvedValue({ data: { url: "https://github.com/login/x" }, error: null });
  await expect(actions.startOAuth(fd({ provider: "github" }))).rejects.toThrow("REDIRECT:");
  expect(signInWithOAuth.mock.calls[0]![0].options.scopes).toBe("user:email");
});

test("startOAuth rifiuta un provider non abilitato nella configurazione", async () => {
  const soloOtp = createAuthActions({ ...auth, providers: ["otp"] });
  await expect(soloOtp.startOAuth(fd({ provider: "google" }))).rejects.toThrow(
    "REDIRECT:/login?error=oauth",
  );
  expect(signInWithOAuth).not.toHaveBeenCalled();
});

test("startOAuth rifiuta un provider sconosciuto senza chiamare Supabase", async () => {
  await expect(actions.startOAuth(fd({ provider: "facebook" }))).rejects.toThrow(
    "REDIRECT:/login?error=oauth",
  );
  expect(signInWithOAuth).not.toHaveBeenCalled();
});

test("startOAuth torna all'accesso con un errore se Supabase non restituisce un url", async () => {
  signInWithOAuth.mockResolvedValue({ data: { url: null }, error: null });
  await expect(actions.startOAuth(fd({ provider: "google" }))).rejects.toThrow(
    "REDIRECT:/login?error=oauth",
  );
});

test("signOut chiude la sessione e torna alla destinazione di uscita", async () => {
  signOut.mockResolvedValue({ error: null });
  await expect(actions.signOut()).rejects.toThrow("REDIRECT:/");
  expect(signOut).toHaveBeenCalled();
});
