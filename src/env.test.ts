import { afterEach, expect, test } from "vitest";
import { supabaseEnv } from "./env";

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
});

test("restituisce le credenziali quando ci sono entrambe", () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
  expect(supabaseEnv()).toEqual({ url: "https://x.supabase.co", anonKey: "anon" });
});

test("restituisce null se ne manca anche solo una", () => {
  expect(supabaseEnv()).toBeNull();
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  expect(supabaseEnv()).toBeNull();
});
