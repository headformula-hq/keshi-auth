import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));

// cache() di React memoizza per render pass: fuori da un render non serve, e
// mockandola i test restano indipendenti l'uno dall'altro.
vi.mock("react", () => ({ cache: <T,>(fn: T) => fn }));

const { getUser, redirect } = vi.hoisted(() => ({
  getUser: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

vi.mock("./client", () => ({
  createServerAuthClient: async () => ({ auth: { getUser } }),
}));
vi.mock("next/navigation", () => ({ redirect }));

const { getSessionUser, requireUser } = await import("./session");

const auth = {
  appName: "Test",
  providers: ["otp" as const],
  callbackPath: "/auth/callback",
  paths: { signIn: "/login", afterSignIn: "/app", afterSignOut: "/", protected: ["/app"] },
};

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
  getUser.mockReset();
  redirect.mockClear();
});

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
});

test("restituisce id ed email dell'utente autenticato", async () => {
  getUser.mockResolvedValue({ data: { user: { id: "u1", email: "mario@example.com" } } });
  expect(await getSessionUser()).toEqual({ id: "u1", email: "mario@example.com" });
});

test("un utente senza email non fa esplodere il chiamante", async () => {
  getUser.mockResolvedValue({ data: { user: { id: "u1", email: null } } });
  expect(await getSessionUser()).toEqual({ id: "u1", email: "" });
});

test("senza utente restituisce null", async () => {
  getUser.mockResolvedValue({ data: { user: null } });
  expect(await getSessionUser()).toBeNull();
});

test("con auth non configurata l'app resta usabile in modalità pubblica", async () => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  expect(await getSessionUser()).toBeNull();
  expect(getUser).not.toHaveBeenCalled();
});

test("requireUser redirige alla pagina di accesso quando non c'è utente", async () => {
  getUser.mockResolvedValue({ data: { user: null } });
  await expect(requireUser(auth)).rejects.toThrow("REDIRECT:/login");
});

test("requireUser restituisce l'utente quando c'è", async () => {
  getUser.mockResolvedValue({ data: { user: { id: "u1", email: "mario@example.com" } } });
  expect(await requireUser(auth)).toEqual({ id: "u1", email: "mario@example.com" });
});
