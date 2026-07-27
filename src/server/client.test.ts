import { afterEach, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));

// Il minimo che il package pretende da @supabase/ssr. Dichiararlo qui rende
// verificate le assert sull'adapter dei cookie, invece di lasciarle su `any`.
type CookieDaScrivere = { name: string; value: string; options: object };
type OpzioniSsr = {
  cookies: {
    getAll: () => { name: string; value: string }[];
    setAll: (toSet: CookieDaScrivere[]) => void;
  };
};

const { createServerClient, cookies, cookieStore } = vi.hoisted(() => {
  const store = {
    getAll: vi.fn(() => [{ name: "sb-token", value: "abc" }]),
    set: vi.fn(),
  };
  return {
    // I parametri vanno dichiarati: senza, TypeScript deduce una funzione a
    // zero argomenti e `mock.calls[0]` diventa una tupla vuota, che non si
    // può destrutturare.
    createServerClient: vi.fn(
      (_url: string, _anonKey: string, _options: OpzioniSsr) => ({ auth: {} }),
    ),
    cookies: vi.fn(async () => store),
    cookieStore: store,
  };
});

vi.mock("@supabase/ssr", () => ({ createServerClient }));
vi.mock("next/headers", () => ({ cookies }));

const { createServerAuthClient } = await import("./client");

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  createServerClient.mockClear();
  cookieStore.set.mockClear();
});

test("senza credenziali fallisce con un messaggio che dice cosa manca", async () => {
  await expect(createServerAuthClient()).rejects.toThrow(/NEXT_PUBLIC_SUPABASE/);
});

test("passa le credenziali e un adapter che legge i cookie della richiesta", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
  await createServerAuthClient();

  const [url, key, options] = createServerClient.mock.calls[0]!;
  expect(url).toBe("https://x.supabase.co");
  expect(key).toBe("anon");
  expect(options.cookies.getAll()).toEqual([{ name: "sb-token", value: "abc" }]);
});

test("setAll tenta la scrittura e assorbe l'errore del Server Component", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
  cookieStore.set.mockImplementationOnce(() => {
    // Next vieta la scrittura dei cookie durante il render di un Server Component.
    throw new Error("Cookies can only be modified in a Server Action");
  });
  await createServerAuthClient();

  const [, , options] = createServerClient.mock.calls[0]!;
  expect(() =>
    options.cookies.setAll([{ name: "sb-token", value: "nuovo", options: {} }]),
  ).not.toThrow();
  // Senza questa assert il test passerebbe anche se setAll fosse un no-op:
  // quel che va dimostrato è che la scrittura è stata TENTATA e poi assorbita.
  expect(cookieStore.set).toHaveBeenCalledWith("sb-token", "nuovo", {});
});
