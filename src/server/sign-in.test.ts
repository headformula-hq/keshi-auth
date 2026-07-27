import { expect, test, vi } from "vitest";
import type { AuthConfig } from "../config";

vi.mock("server-only", () => ({}));

const { runOnSignIn } = await import("./sign-in");

const base: AuthConfig = {
  appName: "Test",
  providers: ["otp"],
  callbackPath: "/auth/callback",
  paths: { signIn: "/login", afterSignIn: "/app", afterSignOut: "/", protected: ["/app"] },
};

const utente = {
  id: "u1",
  email: "mario@example.com",
  created_at: "2026-01-01T10:00:00Z",
  last_sign_in_at: "2026-07-27T10:00:00Z",
} as never;

test("senza hook manda alla destinazione predefinita", async () => {
  expect(await runOnSignIn(base, utente, null)).toBe("/app");
});

test("un next interno vince sulla destinazione predefinita", async () => {
  expect(await runOnSignIn(base, utente, "/app/avvisi")).toBe("/app/avvisi");
});

test("un next esterno viene scartato", async () => {
  expect(await runOnSignIn(base, utente, "https://evil.example")).toBe("/app");
});

test("l'hook riceve l'utente e può dirottare il redirect", async () => {
  const onSignIn = vi.fn(async () => ({ redirectTo: "/onboarding" }));
  const target = await runOnSignIn({ ...base, onSignIn }, utente, null);
  expect(target).toBe("/onboarding");
  expect(onSignIn).toHaveBeenCalledWith(
    expect.objectContaining({
      user: expect.objectContaining({ id: "u1", email: "mario@example.com" }),
      isNewUser: false,
    }),
  );
});

test("un hook che non restituisce nulla lascia la destinazione predefinita", async () => {
  const onSignIn = vi.fn(async () => undefined);
  expect(await runOnSignIn({ ...base, onSignIn }, utente, "/app/avvisi")).toBe("/app/avvisi");
});
