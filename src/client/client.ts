"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "../env";

const fetchWithTimeout: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(10000) });

export function createBrowserAuthClient() {
  const env = supabaseEnv();
  if (!env) {
    throw new Error(
      "keshi-auth: NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY sono obbligatorie.",
    );
  }
  return createBrowserClient(env.url, env.anonKey, {
    global: { fetch: fetchWithTimeout },
  });
}
