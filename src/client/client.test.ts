import { afterEach, expect, test, vi } from "vitest";

const { createBrowserClient } = vi.hoisted(() => ({
  createBrowserClient: vi.fn(
    (
      _url: string,
      _anonKey: string,
      _options: { global: { fetch: typeof fetch } },
    ) => ({ auth: {} }),
  ),
}));

vi.mock("@supabase/ssr", () => ({ createBrowserClient }));

const { createBrowserAuthClient } = await import("./client");

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  createBrowserClient.mockClear();
});

test("senza credenziali fallisce con un messaggio che dice cosa manca", () => {
  expect(() => createBrowserAuthClient()).toThrow(/NEXT_PUBLIC_SUPABASE/);
});

test("passa le credenziali e il fetch con timeout al client browser", () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
  createBrowserAuthClient();

  const [url, key, options] = createBrowserClient.mock.calls[0]!;
  expect(url).toBe("https://x.supabase.co");
  expect(key).toBe("anon");
  expect(typeof options.global.fetch).toBe("function");
});
